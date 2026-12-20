package main

import "math"

const (
	ascend  = 32
	descend = 64
)

// A swept disc is conservative for the rotor tips, even while yawing in place.
func (w *world) skyClear(c *shuttle, x, z, h float64) bool {
	r := c.spec().Rotor
	if math.Max(math.Abs(x), math.Abs(z))+r > district.Half {
		return false
	}
	hits := func(a, b, l, d float64) bool {
		return math.Hypot(math.Max(0, math.Abs(x-a)-l/2), math.Max(0, math.Abs(z-b)-d/2)) < r
	}
	if h < 8 && hits(0, 0, 28, 28) {
		return false
	}
	for _, a := range district.Blocks {
		if h < a[4]+1.5 && hits(a[0], a[1], a[2], a[3]) {
			return false
		}
	}
	if h < 5.5 {
		for _, a := range district.Groves {
			if math.Hypot(x-a[0], z-a[1]) < r+1.65 {
				return false
			}
		}
	}
	for i, s := range district.Fleet {
		other := w.at(i)
		if other == c || math.Abs(other.Alt-h) > 3 {
			continue
		}
		if math.Hypot(x-other.X, z-other.Z) < r+math.Max(s.Rotor, math.Hypot(s.W, s.D)*.5) {
			return false
		}
	}
	if h >= 3 {
		return true
	}
	for _, a := range district.Targets {
		if hits(a[0], a[1], .72, .55) {
			return false
		}
	}
	for _, p := range w.Players {
		if w.car(p.ID) == nil && math.Hypot(p.X-x, p.Z-z) < r+radius {
			return false
		}
	}
	for _, b := range w.Bikes {
		if math.Hypot(b.X-x, b.Z-z) < r+1 {
			return false
		}
	}
	for _, b := range w.Props {
		if math.Hypot(b.X-x, b.Z-z) < r+.39 {
			return false
		}
	}
	return true
}
func (w *world) recoverAircraft(c *shuttle) {
	s := c.spec()
	for ring := 0; ring < 18; ring++ {
		for j := 0; j < 12; j++ {
			a := float64(j) * math.Pi / 6
			x, z := s.X+float64(ring)*4*math.Sin(a), s.Z+float64(ring)*4*math.Cos(a)
			if w.skyClear(c, x, z, 0) {
				*c = shuttle{X: x, Z: z, index: c.index}
				return
			}
		}
	}
}
func (w *world) fly(c *shuttle, p *player) {
	x, y := p.axes()
	vertical := axis(p.keys, ascend, descend)
	if p.Lock > .18 || p.keys&brake != 0 {
		x, y, vertical = 0, 0, 0
	}
	c.Lift += (vertical*6 - c.Lift) * ease(9)
	if math.Abs(c.Lift) < .015 {
		c.Lift = 0
	}
	h := clamp(c.Alt+c.Lift*dt, 0, 35)
	if w.skyClear(c, c.X, c.Z, h) {
		if h == 0 && c.Alt > 0 {
			w.sound("stand", c.X, c.Z)
		}
		c.Alt = h
	} else {
		c.Lift = 0
	}
	if c.Alt == 0 {
		c.Speed, c.Lift, c.Steer = 0, 0, 0
		return
	}
	c.Steer += (-x - c.Steer) * ease(7)
	c.Angle = turn(c.Angle + c.Steer*1.6*dt)
	rate := 2.6
	if p.keys&brake != 0 {
		rate = 9
	}
	c.Speed += (-y*c.spec().Speed - c.Speed) * ease(rate)
	if math.Abs(c.Speed) < .01 {
		c.Speed = 0
	}
	q := c.at(0, c.Speed*dt)
	if w.skyClear(c, q.x, q.z, c.Alt) {
		c.X, c.Z = q.x, q.z
	} else {
		if math.Abs(c.Speed) > 2 {
			w.sound("impact", c.X, c.Z)
		}
		c.Speed *= -.23
	}
}
