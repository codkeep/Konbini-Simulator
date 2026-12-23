package main

import (
	b2 "github.com/ByteArena/box2d"
	"math"
)

// Box2D uses (X,Z) in metres. Positive scene yaw is clockwise in that plane.
type prop struct{ X, Z, Angle float64 }
type simulation struct {
	space       b2.B2World
	cars, props []*b2.B2Body
	bikes       []*b2.B2Body
	rail        [railCars]*b2.B2Body
	feet        map[*player]*b2.B2Body
	units       []unitBody
	room        *world
	soundAfter  int64
}

func vec(x, z float64) b2.B2Vec2 { return b2.MakeB2Vec2(x, z) }
func (s *simulation) body(q box, density float64) *b2.B2Body {
	d := b2.MakeB2BodyDef()
	d.Position = vec(q.x, q.z)
	d.Angle = -q.a
	if density > 0 {
		d.Type = b2.B2BodyType.B2_dynamicBody
		d.Bullet = true
		d.AngularDamping = 4
	}
	if density < 0 {
		d.Type = b2.B2BodyType.B2_kinematicBody
	}
	body := s.space.CreateBody(&d)
	f := b2.MakeB2FixtureDef()
	f.Friction = .28
	f.Restitution = .28
	f.Density = math.Max(0, density)
	f.Filter = b2.MakeB2Filter()
	if q.d == 0 {
		shape := b2.MakeB2CircleShape()
		shape.M_radius = q.w
		f.Shape = &shape
	} else {
		shape := b2.MakeB2PolygonShape()
		shape.SetAsBox(q.w/2, q.d/2)
		f.Shape = &shape
	}
	body.CreateFixtureFromDef(&f)
	return body
}
func (s *simulation) BeginContact(b2.B2ContactInterface)            {}
func (s *simulation) EndContact(b2.B2ContactInterface)              {}
func (s *simulation) PreSolve(b2.B2ContactInterface, b2.B2Manifold) {}
func (s *simulation) PostSolve(c b2.B2ContactInterface, i *b2.B2ContactImpulse) {
	total := 0.
	for _, v := range i.NormalImpulses[:i.Count] {
		total += v
	}
	if total < .8 || s.soundAfter > s.room.Tick {
		return
	}
	m := b2.MakeB2WorldManifold()
	c.GetWorldManifold(&m)
	s.room.sound("impact", m.Points[0].X, m.Points[0].Y)
	s.soundAfter = s.room.Tick + 12
}
func (s *simulation) addCar(c *shuttle) {
	m := c.spec()
	density := 1.6
	if m.Rotor > 0 {
		density = -1
	} else if len(m.Seats) >= 6 {
		density = 1.88
	}
	s.cars = append(s.cars, s.body(box{c.X, c.Z, m.W, m.D, c.Angle}, density))
}
func (s *simulation) addBike(b bicycle) {
	s.bikes = append(s.bikes, s.body(box{b.X, b.Z, .39, 1.85, b.Angle}, -1))
}
func (w *world) initPhysics() {
	s := &simulation{space: b2.MakeB2World(vec(0, 0)), feet: make(map[*player]*b2.B2Body), room: w}
	w.physics = s
	// Keep the standard filter active so static geometry participates in contacts.
	s.space.SetContactFilter(&b2.B2ContactFilter{})
	s.space.SetContactListener(s)
	// Plaza paving is handled by vehicleGround. Only the actual buildings,
	// pond, street furniture and posts on it should block a vehicle.
	for _, q := range walls {
		s.body(q, 0)
	}
	s.bridgeRails()
	for _, a := range poles {
		s.body(box{a.x, a.z, a.r, 0, 0}, 0)
	}
	h := district.Half
	for _, sign := range []float64{-1, 1} {
		s.body(box{sign * (h + .5), 0, 1, 2 * h, 0}, 0)
		s.body(box{0, sign * (h + .5), 2 * h, 1, 0}, 0)
	}
	for i := 0; i <= len(w.Fleet); i++ {
		s.addCar(w.at(i))
	}
	for _, b := range w.Bikes {
		s.addBike(b)
	}
	for i, c := range w.Rail.Cars {
		s.rail[i] = s.body(box{c.X, c.Z, c.spec().W, c.spec().D, c.Angle}, -1)
	}
	for _, a := range district.Pucks {
		b := s.body(box{a[0], a[1], .36, 0, 0}, 1.2)
		b.SetLinearDamping(1.65)
		b.GetFixtureList().SetRestitution(.66)
		s.props = append(s.props, b)
		w.Props = append(w.Props, prop{a[0], a[1], 0})
	}
}
func (s *simulation) remove(p *player) {
	if b := s.feet[p]; b != nil {
		s.space.DestroyBody(b)
		delete(s.feet, p)
	}
}
func (w *world) resetPins() bool {
	for _, a := range district.Pucks {
		q := point{a[0], a[1]}
		if w.vehicleContact(&q, .38, nil, false) {
			return false
		}
		for _, p := range w.Players {
			if math.Hypot(a[0]-p.X, a[1]-p.Z) < .65 {
				return false
			}
		}
	}
	for i, a := range district.Pucks {
		b := w.physics.props[i]
		b.SetTransform(vec(a[0], a[1]), 0)
		b.SetLinearVelocity(vec(0, 0))
		b.SetAngularVelocity(0)
		b.SetAwake(true)
		w.Props[i] = prop{a[0], a[1], 0}
	}
	return true
}
func (w *world) simulate() {
	s := w.physics
	for _, p := range w.Players {
		if p.HP == 0 || p.Deck > 0 || w.car(p.ID) != nil || w.mount(p.ID) != nil {
			s.remove(p)
			continue
		}
		b := s.feet[p]
		if b == nil {
			b = s.body(box{p.X, p.Z, radius, 0, 0}, -1)
			s.feet[p] = b
		}
		setRoadMask(b, footMask(point{p.X, p.Z}, p.Deck))
		b.SetTransform(vec(p.X, p.Z), 0)
		b.SetLinearVelocity(vec(p.vx, p.vz))
	}
	for i, b := range s.bikes {
		bike := w.Bikes[i]
		setRoadMask(b, footMask(point{bike.X, bike.Z}, bike.Deck))
		b.SetTransform(vec(bike.X, bike.Z), -bike.Angle)
		b.SetLinearVelocity(vec(math.Sin(bike.Angle)*bike.Speed, math.Cos(bike.Angle)*bike.Speed))
	}
	for i, b := range s.cars {
		c := w.at(i)
		var driver *player
		for _, p := range w.Players {
			if p.ID == c.Seats[0] {
				driver = p
				break
			}
		}
		if c.spec().Rotor > 0 {
			if driver != nil && driver.HP > 0 {
				w.fly(c, driver)
			} else if c.airborne() {
				w.fallAircraft(c)
			}
			b.SetActive(c.Deck == 0 && c.Alt < 2.5)
			b.SetTransform(vec(c.X, c.Z), -c.Angle)
			continue
		}
		setRoadMask(b, roadMask(c.Deck, c.Ground))
		c.drive(b, driver)
	}
	for i, b := range s.rail {
		c := &w.Rail.Cars[i]
		mask := uint16(streetMask)
		if c.Alt > .38 {
			mask = roadMask(bridgeDeck, c.Alt-.29)
		}
		setRoadMask(b, mask)
		b.SetTransform(vec(c.X, c.Z), -c.Angle)
		b.SetLinearVelocity(vec(math.Sin(c.Angle)*c.Speed, math.Cos(c.Angle)*c.Speed))
	}
	s.space.Step(dt, 8, 4)
	for i, b := range s.cars {
		c := w.at(i)
		if c.spec().Rotor > 0 {
			continue
		}
		q, v := b.GetPosition(), b.GetLinearVelocity()
		c.X, c.Z, c.Angle = q.X, q.Y, turn(-b.GetAngle())
		c.Deck = travelDeck(point{c.X, c.Z}, c.Deck)
		level := w.vehicleGround(c)
		if c.Deck == bridgeDeck {
			// Ease onto the rail heads at the ramp foot, then follow the
			// actual grade without lagging behind the wheels on the climb.
			c.Ground += clamp(level-c.Ground, -.035, .035)
		} else {
			c.Ground += (level - c.Ground) * ease(14)
		}
		sn, cs := math.Sincos(c.Angle)
		c.Speed = sn*v.X + cs*v.Y
		c.Spin += dt * c.Speed / .29
	}
	for i, b := range s.props {
		q := b.GetPosition()
		w.Props[i] = prop{q.X, q.Y, turn(-b.GetAngle())}
	}
}
func (c *shuttle) drive(b *b2.B2Body, p *player) {
	x, y, acc := 0., 0., c.spec().Speed*.87
	large := len(c.spec().Seats) >= 6
	if large {
		acc *= .9
	}
	if p != nil && p.HP > 0 {
		x, y = p.axes()
	}
	target := -y * c.spec().Speed
	if y > 0 {
		target *= .38
	}
	if c.Speed*target < 0 {
		acc *= 2
	}
	braking := p == nil || p.HP == 0 || p.keys&brake != 0 || p.Lock > .18
	if braking {
		acc, target = 19, 0
	}
	c.Speed += clamp(target-c.Speed, -acc*dt, acc*dt)
	c.Steer += (-x - c.Steer) * ease(10)
	if math.Abs(c.Steer) < .001 {
		c.Steer = 0
	}
	yaw := c.Steer * (1.34 + .13*math.Min(math.Abs(c.Speed), 4))
	if large {
		yaw *= .86
	}
	if c.Speed < -.05 {
		yaw = -yaw
	}
	sn, cs := math.Sincos(c.Angle)
	v := b.GetLinearVelocity()
	lateral := (cs*v.X - sn*v.Y) * math.Exp(-14*dt)
	if braking {
		// Grip under braking stops residual lateral motion even with steering held.
		lateral += clamp(-lateral, -acc*dt, acc*dt)
	}
	if math.Abs(lateral) < .001 {
		lateral = 0
	}
	b.SetLinearVelocity(vec(sn*c.Speed+cs*lateral, cs*c.Speed-sn*lateral))
	b.SetAngularVelocity(-yaw)
}
