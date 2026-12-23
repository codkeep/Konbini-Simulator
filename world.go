package main

import "math"

const (
	doorX   = -1.315
	doorZ   = .508
	radius  = .237
	dt      = .01
	forward = 1
	back    = 2
	left    = 4
	right   = 8
	brake   = 16
	sprint  = 1 << 7
	crouch  = 1 << 8
)

const sprintMultiplier = 1.8

func clamp(x, lo, hi float64) float64 { return math.Min(math.Max(x, lo), hi) }
func turn(x float64) float64          { return math.Atan2(math.Sin(x), math.Cos(x)) }
func ease(rate float64) float64       { return 1 - math.Exp(-rate*dt) }
func axis(mask, a, b int) float64 {
	var d float64
	if mask&a != 0 {
		d++
	}
	if mask&b != 0 {
		d--
	}
	return d
}

type point struct{ x, z float64 }
type box struct{ x, z, w, d, a float64 }
type post struct{ x, z, r float64 }

var shelves = []box{
	{-3.81, -2.97, 1.78, .442, 0}, {.28, -2.97, 1.68, .442, 0},
	{-3.81, -1.5, 1.78, .442, 0}, {.28, -1.5, 1.68, .442, 0},
	{2.139, -2.37, .442, 2.89, 0}, {-3.48, -.28, 1.72, .442, 0}, {.86, -.2, 1.47, .442, 0},
}
var walls = append([]box{
	{-5.65, -2.383, .182, 5.68, 0}, {2.46, -2.391, .206, 5.705, 0}, {-1.6, -5.198, 8.302, .253, 0},
	{-4.02, .362, 3.445, .196, 0}, {1.116, .362, 2.87, .196, 0}, {-1.535, -4.731, 7.69, .714, 0},
	{-1.456, -3.02, 1.384, .73, 0}, {-5.107, .889, 1.239, .836, .035}, {-3.895, .77, .956, .529, 0}, {-2.808, .797, .649, .372, -.094},
	{-6.08, 2.333, .72, .507, .18}, {-3.6, 2.748, 3.237, .121, 0}, {3.855, .204, .121, 3.493, 0},
	{-6.427, -3.437, .658, 3.56, 0}, {2.94, -1.749, .658, 2.39, 0},
	{-.435, -5.787, 2.112, .627, 0}, {-4.8, -6.193, .739, .526, .05}, {2.836, -5.908, .739, .526, -.176},
	{1.547, -5.792, 1.408, .599, 0}, {-4.31, -5.741, 1.442, .604, 0},
}, shelves...)
var poles = []post{{-6.281, 1.044, .323}, {-6.636, .376, .21}, {2.782, 1.093, .373}, {2.981, .421, .255}, {3.827, 2.066, .19}, {3.846, -2.028, .098}, {3.92, -3.73, .118}, {3.72, -4.893, .171}, {-6.482, -5.855, .173}, {3.14, -4.121, .179}, {-5.45, 2.488, .179}}

func init() { poles = append(poles, post{-1.45, -3.78, .24}) }

func repel(p *point, x, z, r float64) bool {
	dx, dz := p.x-x, p.z-z
	d2 := dx*dx + dz*dz
	if d2 >= r*r {
		return false
	}
	if d2 < 1e-12 {
		p.x = x + r
		return true
	}
	scale := r / math.Sqrt(d2)
	p.x = x + dx*scale
	p.z = z + dz*scale
	return true
}

// Project a walking circle onto the outside of the nearest face or corner.
func (b box) push(p *point, r float64) bool {
	dx, dz := p.x-b.x, p.z-b.z
	c, s := 1., 0.
	if b.a != 0 {
		s, c = math.Sincos(b.a)
	}
	u, v := dx*c-dz*s, dx*s+dz*c
	if math.Abs(u) >= b.w/2+r || math.Abs(v) >= b.d/2+r {
		return false
	}
	x, z := clamp(u, -b.w/2, b.w/2), clamp(v, -b.d/2, b.d/2)
	return repel(p, b.x+x*c+z*s, b.z+z*c-x*s, r)
}
func blocked(p *point, r float64, stop bool) bool {
	hit := false
	for _, b := range walls {
		if b.push(p, r) {
			if stop {
				return true
			}
			hit = true
		}
	}
	for _, b := range poles {
		if repel(p, b.x, b.z, r+b.r) {
			if stop {
				return true
			}
			hit = true
		}
	}
	return hit
}
func clearStreet(p point, r float64) bool {
	if math.Max(math.Abs(p.x), math.Abs(p.z))+r > district.Half-.035 {
		return false
	}
	if p.x > -5.77-r && p.x < 2.57+r && p.z > -5.37-r && p.z < .47+r {
		return false
	}
	return !blocked(&p, r, true)
}
func (w *world) canRide(b *bicycle, x, z, a float64) bool {
	s, c := math.Sincos(a)
	deck := travelDeck(point{x, z}, b.Deck)
	for _, part := range [...][2]float64{{-.77, .177}, {-.43, .21}, {-.06, .244}, {.295, .3}, {.63, .233}, {.789, .162}} {
		q := point{x + s*part[0], z + c*part[0]}
		if at, ok := bridgeAt(q); ok && (deck == bridgeDeck || at.height <= .18 && math.Abs(at.side) < bridgeEdge) {
			if math.Abs(at.side)+part[1] > bridgeEdge {
				return false
			}
		} else if !clearStreet(q, part[1]) {
			return false
		}
		if w.trafficContact(&q, part[1], b, false, deck) {
			return false
		}
	}
	return true
}

func (w *world) canRidePath(b *bicycle, x, z, a float64) bool {
	turnAmount := turn(a - b.Angle)
	distance := math.Max(math.Hypot(x-b.X, z-b.Z), math.Abs(turnAmount))
	steps := int(math.Ceil(distance / .05))
	if steps < 1 {
		steps = 1
	}
	for i := 1; i <= steps; i++ {
		fraction := float64(i) / float64(steps)
		if !w.canRide(b, b.X+(x-b.X)*fraction, b.Z+(z-b.Z)*fraction, b.Angle+turnAmount*fraction) {
			return false
		}
	}
	return true
}

type bicycle struct {
	Proprietor, Variant                          int     `json:",omitempty"`
	Deck                                         int     `json:",omitempty"`
	Bell                                         float64 `json:",omitempty"`
	X, Z, Angle, Steer, Speed, Bank, Phase, Spin float64
	Owner                                        int
}

func (b *bicycle) push(p *point, padding float64) bool {
	s, c := math.Sincos(b.Angle)
	d := clamp((p.x-b.X)*s+(p.z-b.Z)*c, -.78, .76)
	r := .165
	if d > .17 {
		r = .236
	}
	return repel(p, b.X+d*s, b.Z+d*c, padding+r)
}
func (w *world) park(b *bicycle, rider *player) (point, bool) {
	s, c := math.Sincos(b.Angle)
	for _, d := range [...]float64{-.2, .12, -.54, .54, -.81, .81} {
		for _, side := range [...]float64{-.58, .58, -.84, .84} {
			spot := point{b.X + s*d + c*side, b.Z + c*d - s*side}
			if w.landing(spot, rider) {
				return spot, true
			}
		}
	}
	return point{}, false
}
func (b *bicycle) release() { b.Owner = 0; b.Speed = 0; b.Steer = 0; b.Bank = 0 }

func (p *player) inside() bool {
	return p.Deck == 0 && p.X > -5.67 && p.X < 2.47 && p.Z < doorZ && p.Z > -5.231
}
func (p *player) direction() (float64, float64) {
	strafe, move := p.axes()
	s, c := math.Sincos(p.yaw)
	scale := math.Max(1, math.Hypot(strafe, move))
	return (strafe*c + move*s) / scale, (move*c - strafe*s) / scale
}
func (w *world) walk(p *player) {
	p.stepPosture(w.Tick)
	dx, dz := p.direction()
	speed := 2.099
	if p.inside() {
		speed = 1.64
	} else if p.Meal > w.Tick {
		speed = 3.15
	}
	if p.Crouching {
		speed *= crouchMultiplier
	} else if p.keys&(sprint|crouch) == sprint {
		speed *= sprintMultiplier
	}
	dx, dz = dx*speed, dz*speed
	k := ease(29)
	switch {
	case w.Tick < p.stunUntil || p.HP == 0:
		dx, dz, k = 0, 0, ease(10)
	case p.swing != nil && w.Tick <= p.Attack+p.swing.Windup+p.swing.Active:
		dx, dz = dx*.35, dz*.35
	case p.aim != nil && p.Lock <= 0:
		// Keep the gun on the sightline even when moving sideways.
		p.facing = *p.aim
		if dx != 0 || dz != 0 {
			k = ease(18)
		}
	case dx != 0 || dz != 0:
		k = ease(18)
		p.facing = math.Atan2(dx, dz)
	}
	p.Angle = turn(p.Angle + turn(p.facing-p.Angle)*ease(15))
	p.vx += (dx - p.vx) * k
	p.vz += (dz - p.vz) * k
	q := w.walkBounds(p, point{p.X + p.vx*dt, p.Z + p.vz*dt})
	p.motion.step = vec(q.x-p.X, q.z-p.Z)
	p.X, p.Z = q.x, q.z
}

func (w *world) walkBounds(p *player, q point) point {
	if p.Deck > 0 {
		return w.walkRoof(q, p)
	}
	p.Deck = travelDeck(q, p.Deck)
	if p.Deck == bridgeDeck {
		return w.walkBridge(q)
	}
	limit := district.Half - radius - .026
	for i := 0; i < 3; i++ {
		q.x = clamp(q.x, -limit, limit)
		q.z = clamp(q.z, -limit, limit)
		hit := blocked(&q, radius, false)
		for _, side := range [...]float64{-1, 1} {
			panel := box{doorX + side*(.491+.952*w.Door), doorZ, .99, .114, 0}
			hit = panel.push(&q, radius) || hit
		}
		hit = w.vehicleContact(&q, radius, nil, false) || hit
		if !hit {
			break
		}
	}
	return q
}

func (p *player) advanceStride(dist float64) {
	p.Walk += (math.Min(1, dist/dt/1.54) - p.Walk) * ease(19)
	if p.Walk < .0001 {
		p.Walk = 0
	}
	p.Stride += dist * math.Pi / .609
}
func (w *world) ride(p *player, b *bicycle) {
	xAxis, yAxis := p.axes()
	steer, throttle := -xAxis, -yAxis
	target := throttle * 1.43
	if throttle > 0 {
		target = throttle * 3.55
	}
	acc := 3.25
	switch {
	case p.HP == 0:
		target, steer, acc = 0, 0, 14
	case p.keys&brake != 0 || p.Lock > .18:
		target = 0
		acc = 14
	case b.Speed*target < 0:
		acc = 9
	case throttle != 0:
		acc = 4.65
	}
	b.Speed += clamp(target-b.Speed, -acc*dt, acc*dt)
	b.Steer += (steer - b.Steer) * ease(13)
	if math.Abs(b.Steer) < .001 {
		b.Steer = 0
	}
	da := b.Steer * (1.85 + .22*math.Abs(b.Speed)) * dt
	if b.Speed < -.05 {
		da = -da
	}
	if da != 0 && w.canRidePath(b, b.X, b.Z, b.Angle+da) {
		b.Angle = turn(b.Angle + da)
	}
	ds := b.Speed * dt
	s, c := math.Sincos(b.Angle)
	x, z := b.X+s*ds, b.Z+c*ds
	if ds != 0 && w.canRidePath(b, x, z, b.Angle) {
		b.X, b.Z = x, z
		b.Spin -= ds / .365
		b.Phase -= ds * 2 * math.Pi / 2.44
	} else if ds != 0 {
		if math.Abs(b.Speed) > 1.1 {
			w.sound("stop", b.X, b.Z)
		}
		b.Speed = 0
	}
	b.Bank += (-b.Steer*math.Abs(b.Speed)*.042 - b.Bank) * ease(7)
	b.Deck = travelDeck(point{b.X, b.Z}, b.Deck)
	p.Deck = b.Deck
	p.X, p.Z, p.Angle = b.X, b.Z, b.Angle
}
