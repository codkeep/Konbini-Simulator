package main

import "math"

const (
	ascend  = 32
	descend = 64
)

type roofDeck struct{ x, z, w, d, height float64 }

// Deck IDs in snapshots are one-based indices into the shared helipad list.
var rooftops []roofDeck

func (d roofDeck) contains(q point, margin float64) bool {
	return math.Abs(q.x-d.x)+margin <= d.w/2 && math.Abs(q.z-d.z)+margin <= d.d/2
}

func aircraftFootprint(s vehicleSpec) float64 {
	return math.Max(s.Rotor, math.Hypot(s.W/2, s.D/2)) + .22
}

func (c *shuttle) deckAt(q point) int {
	for i, d := range rooftops {
		if d.contains(q, aircraftFootprint(c.spec())) {
			return i + 1
		}
	}
	return 0
}

func (w *world) playerInAir(p *player) bool {
	c := w.car(p.ID)
	return c != nil && c.airborne()
}

func (w *world) roofContact(q *point, deck int, padding float64) bool {
	d := rooftops[deck-1]
	hit := false
	for i, s := range district.Fleet {
		if s.Rotor == 0 {
			continue
		}
		c := w.at(i)
		if c.Alt < d.height-.1 || c.Alt >= d.height+1.75 {
			continue
		}
		body := box{c.X, c.Z, s.W + .12, s.D + .12, c.Angle}
		hit = body.push(q, padding) || hit
	}
	return hit
}

func (w *world) roofExitClear(q point, rider *player, deck int) bool {
	if !rooftops[deck-1].contains(q, radius+.04) || w.roofContact(&q, deck, radius+.015) {
		return false
	}
	for _, peer := range w.Players {
		if peer != rider && peer.Deck == deck && math.Hypot(peer.X-q.x, peer.Z-q.z) < .51 {
			return false
		}
	}
	return true
}

func (w *world) walkRoof(q point, p *player) point {
	d := rooftops[p.Deck-1]
	dx, dz := d.w/2-radius-.04, d.d/2-radius-.04
	for i := 0; i < 3; i++ {
		q.x = clamp(q.x, d.x-dx, d.x+dx)
		q.z = clamp(q.z, d.z-dz, d.z+dz)
		if !w.roofContact(&q, p.Deck, radius) {
			return q
		}
	}
	return point{p.X, p.Z}
}

// Use a swept rotor disc in flight. At a marked flat roof the rotor passes
// above the deck, while the entire undercarriage stays within its edge.
func (w *world) skyClear(c *shuttle, x, z, h float64) bool {
	s := c.spec()
	r := s.Rotor
	if math.Max(math.Abs(x), math.Abs(z))+r > district.Half {
		return false
	}
	hits := func(a, b, l, d float64) bool {
		return math.Hypot(math.Max(0, math.Abs(x-a)-l/2), math.Max(0, math.Abs(z-b)-d/2)) < r
	}
	if h < 5.45 && hits(-1.44, -1.21, 11.12, 8.52) {
		return false
	}
	deck := c.deckAt(point{x, z})
	for _, a := range district.Blocks {
		if h >= a[4]+1.45 || !hits(a[0], a[1], a[2], a[3]) {
			continue
		}
		if deck == 0 {
			return false
		}
		d := rooftops[deck-1]
		if d.x != a[0] || d.z != a[1] || h < d.height {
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
	for i, otherSpec := range district.Fleet {
		other := w.at(i)
		if other == c || math.Abs(other.Alt-h) > 3 {
			continue
		}
		if math.Hypot(x-other.X, z-other.Z) < r+math.Max(otherSpec.Rotor, math.Hypot(otherSpec.W, otherSpec.D)*.5) {
			return false
		}
	}
	if deck != 0 && h < rooftops[deck-1].height+1.75 {
		for _, p := range w.Players {
			if p.Deck != deck || w.car(p.ID) != nil {
				continue
			}
			q := point{p.X, p.Z}
			body := box{x, z, s.W + .12, s.D + .12, c.Angle}
			if body.push(&q, radius) {
				return false
			}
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
		if p.Deck == 0 && w.car(p.ID) == nil && math.Hypot(p.X-x, p.Z-z) < r+radius {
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
	if !c.airborne() && vertical <= 0 {
		return
	}
	c.Lift += (vertical*6 - c.Lift) * ease(9)
	if math.Abs(c.Lift) < .015 {
		c.Lift = 0
	}
	deck, floor := 0, 0.
	if id := c.deckAt(point{c.X, c.Z}); id != 0 && c.Alt >= rooftops[id-1].height {
		deck, floor = id, rooftops[id-1].height
	}
	h := clamp(c.Alt+c.Lift*dt, floor, 35)
	if w.skyClear(c, c.X, c.Z, h) {
		if h == floor {
			if c.airborne() {
				w.sound("stand", c.X, c.Z)
			}
			c.Alt, c.Deck = h, deck
			c.Speed, c.Lift, c.Steer = 0, 0, 0
			return
		}
		c.Alt, c.Deck = h, 0
	} else {
		c.Lift = 0
		if !c.airborne() {
			return
		}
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
