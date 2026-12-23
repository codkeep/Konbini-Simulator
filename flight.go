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

func (s vehicleSpec) rotorHeight() float64 {
	switch s.Model {
	case "helicopter":
		return 2.68
	case "skybus6":
		return 2.56
	default:
		return 2.39
	}
}

// Project the other vehicle onto both pairs of local axes, not a circle
// around its longest diagonal. This leaves room alongside a parked bus.
func bodiesOverlap(a, b box) bool {
	dx, dz := b.x-a.x, b.z-a.z
	s, c := math.Sincos(a.a - b.a)
	s, c = math.Abs(s), math.Abs(c)
	for _, pair := range [2][2]box{{a, b}, {b, a}} {
		u, v := pair[0], pair[1]
		sn, cs := math.Sincos(u.a)
		if 2*math.Abs(dx*cs-dz*sn) >= u.w+c*v.w+s*v.d || 2*math.Abs(dx*sn+dz*cs) >= u.d+s*v.w+c*v.d {
			return false
		}
	}
	return true
}

func (c *shuttle) deckAt(q point) int {
	s := c.spec()
	sn, cs := math.Sincos(c.Angle)
	w := math.Abs(cs)*s.W + math.Abs(sn)*s.D
	h := math.Abs(sn)*s.W + math.Abs(cs)*s.D
	for i, d := range rooftops {
		if math.Abs(q.x-d.x)+w/2+.22 <= d.w/2 && math.Abs(q.z-d.z)+h/2+.22 <= d.d/2 {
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
	for i := 0; i <= len(w.Fleet); i++ {
		s := w.at(i).spec()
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
		// Type 7 blocks are only layout envelopes for the separately drawn
		// landmarks. Their raw AABBs were much larger than the visible bases.
		if a[5] == 7 {
			continue
		}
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
	body := box{x, z, s.W, s.D, c.Angle}
	if !siteFlightClear(body, h, s.rotorHeight(), r) {
		return false
	}
	// A vertical ascent should not be blocked by the ground object that the
	// aircraft is lifting away from. Keep the building and aircraft checks
	// below as hard limits, but let the rotor clear water, lots, rails and
	// groves while the craft is still climbing straight up.
	rising := h > c.Alt && x == c.X && z == c.Z
	if !rising && h < 1.15 {
		for _, b := range line.Water {
			if bodiesOverlap(body, box{b[0], b[1], b[2], b[3], b[4]}) {
				return false
			}
		}
	}
	rotorBottom := h + s.rotorHeight() - .15
	if !rising && h < 7.35 {
		for _, lot := range line.Lots {
			q := point{x, z}
			if math.Abs(x-lot[0]) < 11 && math.Abs(z-lot[1]) < 11 && (box{lot[0], lot[1], 8.51, 6.85, lot[2]}).push(&q, r) {
				return false
			}
		}
	}
	if !rising {
		for i := range w.Rail.Cars {
			m := &w.Rail.Cars[i]
			q := point{x, z}
			if h < m.Alt+2.9 && h+2.8 > m.Alt-.3 && (box{m.X, m.Z, m.spec().W, m.spec().D, m.Angle}).push(&q, r) {
				return false
			}
		}
	}
	if !rising && h < 5.5 {
		for _, a := range district.Groves {
			q := point{a[0], a[1]}
			if body.push(&q, 1.85) || (rotorBottom < 5.5 && math.Hypot(x-a[0], z-a[1]) < r+1.85) {
				return false
			}
		}
	}
	for i := 0; i <= len(w.Fleet); i++ {
		otherSpec := w.at(i).spec()
		other := w.at(i)
		if other.index == c.index && other.Proprietor == c.Proprietor || math.Abs(other.Alt-h) > 3 {
			continue
		}
		if otherSpec.Rotor > 0 {
			if math.Hypot(x-other.X, z-other.Z) < r+otherSpec.Rotor {
				return false
			}
			continue
		}
		top := 2.48
		if otherSpec.Model == "convertible" {
			top = 1.85
		}
		if h >= top || rising {
			continue
		}
		otherBody := box{other.X, other.Z, otherSpec.W, otherSpec.D, other.Angle}
		center := point{x, z}
		if bodiesOverlap(body, otherBody) || (rotorBottom < top && otherBody.push(&center, r)) {
			return false
		}
	}
	for _, p := range w.Players {
		if p.Deck != deck {
			continue
		}
		top := 1.75 + p.JumpY
		if deck != 0 {
			top += rooftops[deck-1].height
		}
		q := point{p.X, p.Z}
		if h < top && (body.push(&q, radius) || (rotorBottom < top && math.Hypot(p.X-x, p.Z-z) < r+radius)) && w.car(p.ID) == nil {
			return false
		}
	}
	if h >= 2 {
		return true
	}
	for _, a := range district.Targets {
		// Interaction markers are low props, not invisible two-metre walls.
		if h < .9 && bodiesOverlap(body, box{a[0], a[1], .72, .55, 0}) {
			return false
		}
	}
	for _, b := range w.Bikes {
		if h < 1.25 && bodiesOverlap(body, box{b.X, b.Z, .47, 1.94, b.Angle}) {
			return false
		}
	}
	for _, b := range w.Props {
		q := point{b.X, b.Z}
		if h < 1 && body.push(&q, .39) {
			return false
		}
	}
	return true
}

func (w *world) skyPoseClear(c *shuttle, x, z, h, angle float64) bool {
	probe := *c
	probe.Angle = angle
	return w.skyClear(&probe, x, z, h)
}

func (w *world) skyPathClear(c *shuttle, x, z, h, angle float64) bool {
	distance := math.Max(math.Hypot(x-c.X, z-c.Z), math.Abs(h-c.Alt))
	steps := int(math.Ceil(distance / .12))
	if steps < 1 {
		steps = 1
	}
	for i := 1; i <= steps; i++ {
		t := float64(i) / float64(steps)
		if !w.skyPoseClear(c, c.X+(x-c.X)*t, c.Z+(z-c.Z)*t, c.Alt+(h-c.Alt)*t, angle) {
			return false
		}
	}
	return true
}

func (w *world) skyRotationClear(c *shuttle, angle float64) bool {
	delta := turn(angle - c.Angle)
	steps := int(math.Ceil(math.Abs(delta) / .12))
	if steps < 1 {
		steps = 1
	}
	for i := 1; i <= steps; i++ {
		t := float64(i) / float64(steps)
		if !w.skyPoseClear(c, c.X, c.Z, c.Alt, c.Angle+delta*t) {
			return false
		}
	}
	return true
}

func (c *shuttle) landingFloor(q point) (int, float64) {
	if id := c.deckAt(q); id != 0 && c.Alt >= rooftops[id-1].height {
		return id, rooftops[id-1].height
	}
	return 0, 0
}

func (w *world) landAircraft(c *shuttle, deck int, floor float64) {
	if c.airborne() {
		w.sound("stand", c.X, c.Z)
	}
	c.Alt, c.Deck = floor, deck
	c.Speed, c.Lift, c.Steer = 0, 0, 0
	c.fallTarget = nil
	c.fallSearchAt = 0
}

func (w *world) fallAircraft(c *shuttle) {
	if target := c.fallTarget; target != nil {
		// Slide away from an obstructed landing surface without crossing it.
		dx, dz := target.x-c.X, target.z-c.Z
		remaining := math.Hypot(dx, dz)
		if remaining > 0 {
			step := math.Min(1, 5*dt/remaining)
			x, z := c.X+dx*step, c.Z+dz*step
			if w.skyPathClear(c, x, z, c.Alt, c.Angle) {
				c.X, c.Z = x, z
				if step < 1 {
					return
				}
			}
		}
		c.fallTarget = nil
	}

	c.Lift = math.Max(-12, c.Lift-9.8*dt)
	deck, floor := c.landingFloor(point{c.X, c.Z})
	h := math.Max(floor, c.Alt+c.Lift*dt)
	if w.skyPathClear(c, c.X, c.Z, h, c.Angle) {
		if h == floor {
			w.landAircraft(c, deck, floor)
		} else {
			c.Alt = h
		}
		return
	}
	c.Lift = 0
	if w.Tick >= c.fallSearchAt {
		c.fallSearchAt = w.Tick + 50
		c.fallTarget = w.emergencyLandingSpot(c)
	}
}

// Inaccessible roofs, traffic and water can block a straight drop. Find a
// nearby landing column that is clear both horizontally and vertically.
func (w *world) emergencyLandingSpot(c *shuttle) *point {
	for distance := 2.; distance <= 36; distance += 2 {
		for i := 0; i < 12; i++ {
			sn, cs := math.Sincos(float64(i) * math.Pi / 6)
			q := point{c.X + distance*sn, c.Z + distance*cs}
			_, floor := c.landingFloor(q)
			if !w.skyPoseClear(c, q.x, q.z, floor, c.Angle) || !w.skyPathClear(c, q.x, q.z, c.Alt, c.Angle) {
				continue
			}
			probe := *c
			probe.X, probe.Z = q.x, q.z
			if w.skyPathClear(&probe, q.x, q.z, floor, c.Angle) {
				return &q
			}
		}
	}
	return nil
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
	deck, floor := c.landingFloor(point{c.X, c.Z})
	h := clamp(c.Alt+c.Lift*dt, floor, 35)
	if w.skyPathClear(c, c.X, c.Z, h, c.Angle) {
		if h == floor {
			w.landAircraft(c, deck, h)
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
	if c.Steer != 0 {
		previous := c.Angle
		c.Angle = turn(c.Angle + c.Steer*1.6*dt)
		if !w.skyRotationClear(c, c.Angle) {
			c.Angle = previous
		}
	}
	rate := 2.6
	if p.keys&brake != 0 {
		rate = 9
	}
	c.Speed += (-y*c.spec().Speed - c.Speed) * ease(rate)
	if math.Abs(c.Speed) < .01 {
		c.Speed = 0
	}
	q := c.at(0, c.Speed*dt)
	if w.skyPathClear(c, q.x, q.z, c.Alt, c.Angle) {
		c.X, c.Z = q.x, q.z
	} else {
		if math.Abs(c.Speed) > 2 {
			w.sound("impact", c.X, c.Z)
		}
		c.Speed *= -.23
	}
}
