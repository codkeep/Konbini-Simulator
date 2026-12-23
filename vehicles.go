package main

import "math"

// Local +Z points forward. Seats are front row first, then the rear row.
type shuttle struct {
	X, Z, Angle, Speed, Steer, Spin float64
	Alt, Ground, Lift               float64 `json:",omitempty"`
	index                           int
	Proprietor, Variant             int `json:",omitempty"`
	Deck                            int `json:",omitempty"`
	Seats                           [8]int
	fallTarget                      *point
	fallSearchAt                    int64
}

func (w *world) at(i int) *shuttle {
	if i == 0 {
		return &w.Cart
	}
	return w.Fleet[i-1]
}
func (w *world) car(id int) *shuttle {
	if rider := w.Rail.Riders[id]; rider != nil {
		return &w.Rail.Cars[rider.Car]
	}
	for i := 0; i <= len(w.Fleet); i++ {
		c := w.at(i)
		if c.seat(id) >= 0 {
			return c
		}
	}
	return nil
}
func (c *shuttle) spec() vehicleSpec {
	if c.index < 0 {
		return district.Railway.Car
	}
	return district.Fleet[c.index]
}
func (c *shuttle) airborne() bool { return c.index >= 0 && c.Alt > 0 && c.Deck == 0 }

func (w *world) mount(id int) *bicycle {
	for i := range w.Bikes {
		if w.Bikes[i].Owner == id {
			return &w.Bikes[i]
		}
	}
	return nil
}
func (c *shuttle) seat(id int) int {
	n := len(c.spec().Seats)
	if n > len(c.Seats) {
		n = len(c.Seats)
	}
	for i, owner := range c.Seats[:n] {
		if owner == id {
			return i
		}
	}
	return -1
}
func (c *shuttle) vacate(i int) {
	c.Seats[i] = 0
	if i == 0 {
		c.Speed, c.Steer, c.Lift = 0, 0, 0
	}
}
func (c *shuttle) at(side, ahead float64) point {
	s, k := math.Sincos(c.Angle)
	return point{c.X + k*side + s*ahead, c.Z - s*side + k*ahead}
}
func (c *shuttle) nearest(p *player) point {
	s, k := math.Sincos(c.Angle)
	dx, dz := p.X-c.X, p.Z-c.Z
	w, d := c.spec().W/2, c.spec().D/2
	return c.at(clamp(dx*k-dz*s, -w, w), clamp(dx*s+dz*k, -d, d))
}
func (c *shuttle) place(p *player, i int) {
	pos := c.spec().Seats[i]
	q := c.at(pos[0], pos[1])
	p.X, p.Z = q.x, q.z
	if i == 0 || p.Weapon == "" {
		p.Angle, p.facing = c.Angle, c.Angle
		if c.index < 0 && i != 0 {
			p.Angle = turn(c.Angle - math.Copysign(math.Pi/2, pos[0]))
			p.facing = p.Angle
		}
	} else if p.swing == nil {
		p.facing = turn(p.yaw + math.Pi)
		if p.aim != nil {
			p.facing = *p.aim
		}
		p.Angle = p.facing
	}
	p.Deck = c.Deck
}
func (w *world) vehicleContact(q *point, r float64, ignore *bicycle, skipCart bool) bool {
	return w.trafficContact(q, r, ignore, skipCart, 0)
}

func (w *world) trafficContact(q *point, r float64, ignore *bicycle, skipCart bool, deck int) bool {
	hit := false
	for i := range w.Rail.Cars {
		c := &w.Rail.Cars[i]
		if (deck == bridgeDeck || c.Alt < 2) && math.Abs(q.x-c.X) < 6+r && math.Abs(q.z-c.Z) < 6+r {
			hit = (box{c.X, c.Z, c.spec().W, c.spec().D, c.Angle}).push(q, r) || hit
		}
	}
	for i := range w.Bikes {
		b := &w.Bikes[i]
		if b != ignore && b.Deck == deck && b.push(q, r) {
			hit = true
		}
	}
	for i := 0; i <= len(w.Fleet); i++ {
		s := w.at(i).spec()
		c := w.at(i)
		if skipCart && i == 0 || c.Deck != deck || c.Alt > 2 {
			continue
		}
		body := box{c.X, c.Z, s.W, s.D, c.Angle}
		hit = body.push(q, r) || hit
	}
	return hit
}
func (w *world) landing(q point, rider *player) bool {
	for _, b := range w.Props {
		if math.Hypot(q.x-b.X, q.z-b.Z) < radius+.41 {
			return false
		}
	}
	deck := rider.Deck
	if deck == bridgeDeck {
		if !bridgeClear(q, radius+.015) {
			return false
		}
	} else if !clearStreet(q, radius+.015) {
		return false
	}
	if w.trafficContact(&q, radius+.015, nil, false, deck) {
		return false
	}
	for _, peer := range w.Players {
		if peer != rider && peer.Deck == deck && !w.playerInAir(peer) && math.Hypot(peer.X-q.x, peer.Z-q.z) < .51 {
			return false
		}
	}
	return true
}
func (w *world) exitCart(c *shuttle, p *player, i int) bool {
	s := c.spec()
	side := math.Copysign(s.W/2+.39, s.Seats[i][0])
	row := s.Seats[i][1]
	for _, x := range []float64{side, -side, side * 1.28, -side * 1.28, 0, .57, -.57} {
		for _, z := range []float64{row, row + .55, row - .55, row + 1.05, row - 1.05, 0, -1, 1, -s.D/2 - .4, s.D/2 + .4} {
			q := c.at(x, z)
			clear := false
			if c.Deck <= 0 {
				clear = w.landing(q, p)
			} else {
				clear = w.roofExitClear(q, p, c.Deck)
			}
			if clear {
				p.X, p.Z, p.Deck = q.x, q.z, c.Deck
				return true
			}
		}
	}
	return false
}
func (w *world) board(c *shuttle, p *player, horn bool) string {
	i := c.seat(p.ID)
	if horn {
		if i != 0 {
			return "只有驾驶员能鸣笛"
		}
		if w.Tick >= p.bellAfter {
			w.sound("horn", c.X, c.Z)
			p.bellAfter = w.Tick + 58
		}
		return ""
	}
	if i >= 0 {
		if c.airborne() {
			return "请在空地或屋顶停机坪停稳后再下机"
		}
		if i > 0 && math.Abs(c.Speed) > .08 {
			return "请等车停稳再下车"
		}
		if i == 0 {
			if math.Abs(c.Speed) > .85 {
				w.sound("stop", c.X, c.Z)
			}
			c.Speed = 0
		}
		if !w.exitCart(c, p, i) {
			return "这里没有落脚的空地"
		}
		c.vacate(i)
		w.sound("stand", p.X, p.Z)
	} else {
		if c.airborne() || c.Deck != p.Deck {
			return "请在停机坪靠近已停稳的飞行器"
		}
		if math.Abs(c.Speed) > .08 {
			return "请等车停稳再上车"
		}
		i = c.seat(0)
		if i < 0 {
			return c.spec().Name + "已满座"
		}
		c.Seats[i] = p.ID
		c.place(p, i)
		w.sound("board", p.X, p.Z)
	}
	p.Walk, p.Reach, p.vx, p.vz, p.Lock = 0, 0, 0, 0, .35
	return ""
}

// Sample the cart footprint against the same obstacles as the street, not curbs.
func (w *world) cartClear(c shuttle) bool {
	for _, side := range [...]float64{-.365, .365} {
		for _, z := range [...]float64{-.91, -.303, .303, .91} {
			q := c.at(side, z)
			if !clearStreet(q, .413) {
				return false
			}
		}
	}
	// Project each parked bicycle onto the four rectangle axes (Box2D contact slop applies).
	for _, b := range w.Bikes {
		separated := false
		for _, a := range []float64{c.Angle, c.Angle + math.Pi/2, b.Angle, b.Angle + math.Pi/2} {
			span := func(yaw, width, depth float64) float64 {
				return .5 * (math.Abs(math.Cos(yaw-a))*width + math.Abs(math.Sin(yaw-a))*depth)
			}
			if math.Abs((b.X-c.X)*math.Cos(a)-(b.Z-c.Z)*math.Sin(a)) >= span(c.Angle, c.spec().W, c.spec().D)+span(b.Angle, .39, 1.85)-.015 {
				separated = true
				break
			}
		}
		if !separated {
			return false
		}
	}
	return true
}
