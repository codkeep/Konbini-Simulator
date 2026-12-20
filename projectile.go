package main

import (
	"math"
	"sync"
)

const rocketBlastRadius = 4.8

var shotGeometryOnce sync.Once
var shotWallTops []float64

// Public fields are the wire protocol shared with the tracer/rocket renderer.
// Pending shots retain their accepted aim while a moving vehicle places riders.
type projectile struct {
	ID, Deck   int
	Kind       string
	X, Y, Z    float64
	VX, VY, VZ float64
	owner      int
	remaining  float64
	spec       *weaponSpec
	carrier    *shuttle
	LaunchAt   int64
	attack     int64
	pending    bool
	pitch      *float64
}

func (w *world) shotSound(kind string, b projectile) {
	w.Sounds = append(w.Sounds, sound{Kind: kind, X: b.X, Y: b.Y, Z: b.Z,
		Angle: math.Atan2(b.VX, b.VZ), Pitch: math.Atan2(b.VY, math.Hypot(b.VX, b.VZ))})
}

func (w *world) canHit(id, deck int, q *player) bool {
	return q.ID != id && q.Deck == deck && q.HP > 0 && q.GuardUntil <= w.Tick && w.car(q.ID) == nil && w.mount(q.ID) == nil
}

func (w *world) combatFloor(p *player) float64 {
	if c := w.car(p.ID); c != nil {
		return c.Alt
	}
	if p.Deck > 0 && p.Deck <= len(rooftops) {
		return rooftops[p.Deck-1].height
	}
	return 0
}

func (w *world) shotOrigin(p *player) (float64, float64, float64) {
	x, z := p.X, p.Z
	if c := w.car(p.ID); c != nil {
		seat := c.seat(p.ID)
		pos := c.spec().Seats[seat]
		q := c.at(pos[0], pos[1])
		x, z = q.x, q.z
	}
	y := w.combatFloor(p) + p.JumpY + 1.04
	if w.car(p.ID) != nil {
		y += .23
	}
	if p.Crouching {
		y -= .44
	}
	return x, y, z
}

// A small aim assist for eight-way keys. Bullets never track after launch.
func (w *world) aimBubble(p *player, reach float64) float64 {
	yaw, best := p.facing, 12*math.Pi/180
	x, y, z := w.shotOrigin(p)
	consider := func(tx, ty, tz float64) {
		dx, dz := tx-x, tz-z
		if math.Sqrt(dx*dx+(ty-y)*(ty-y)+dz*dz) > reach {
			return
		}
		angle := math.Atan2(dx, dz)
		delta := math.Abs(turn(angle - p.facing))
		b := projectile{X: x, Y: y, Z: z, carrier: w.car(p.ID)}
		if delta < best && w.shotObstacle(b, dx, ty-y, dz) > 1 {
			yaw, best = angle, delta
		}
	}
	for _, q := range w.Players {
		if q.ID != p.ID && q.HP > 0 && q.GuardUntil <= w.Tick && w.car(q.ID) == nil && w.mount(q.ID) == nil {
			consider(q.X, w.combatFloor(q)+q.JumpY+.9, q.Z)
		}
	}
	for _, q := range w.Zombies {
		if q.alive() {
			consider(q.X, .9, q.Z)
		}
	}
	return yaw
}

// Older clients supply yaw only. New clients send the crosshair pitch too.
func (w *world) shotSlope(p *player, yaw float64, s *weaponSpec) float64 {
	x, y, z := w.shotOrigin(p)
	best, slope := 8*math.Pi/180, 0.
	consider := func(tx, ty, tz float64) {
		dx, dz := tx-x, tz-z
		d := math.Hypot(dx, dz)
		if d < .05 || math.Hypot(d, ty-y) > s.Reach {
			return
		}
		error := math.Abs(turn(math.Atan2(dx, dz) - yaw))
		b := projectile{X: x, Y: y, Z: z, carrier: w.car(p.ID)}
		if error < best && w.shotObstacle(b, dx, ty-y, dz) > 1 {
			best, slope = error, (ty-y)/d
		}
	}
	for _, q := range w.Players {
		if q.ID != p.ID && q.HP > 0 && q.GuardUntil <= w.Tick && w.car(q.ID) == nil && w.mount(q.ID) == nil {
			consider(q.X, w.combatFloor(q)+q.JumpY+.9, q.Z)
		}
	}
	for _, q := range w.Zombies {
		if q.alive() {
			consider(q.X, .9, q.Z)
		}
	}
	return slope
}

func (w *world) queueShot(p *player, s *weaponSpec, launchAt int64, pitch *float64) {
	w.nextShot++
	x, y, z := w.shotOrigin(p)
	ux, uz := math.Sincos(p.facing)
	w.Shots = append(w.Shots, projectile{ID: w.nextShot, Kind: s.Kind, Deck: p.Deck,
		X: x, Y: y, Z: z, VX: ux * s.Speed, VZ: uz * s.Speed, owner: p.ID,
		remaining: s.Reach, spec: s, carrier: w.car(p.ID), LaunchAt: launchAt, attack: p.Attack, pending: true, pitch: pitch})
}

// Kept as the common ranged entry point for older callers.
func (w *world) fireBubble(p *player, s *weaponSpec) {
	w.queueShot(p, s, w.Tick, nil)
}

// Intersect a segment with a finite vertical cylinder, returning its first
// fraction in [0,1]. Continuous collision also covers fast SMG rounds.
func shotCylinder(b projectile, dx, dy, dz, x, z, r, bottom, top float64) float64 {
	lo, hi := 0., 1.
	if math.Abs(dy) < 1e-9 {
		if b.Y < bottom || b.Y > top {
			return math.Inf(1)
		}
	} else {
		u, v := (bottom-b.Y)/dy, (top-b.Y)/dy
		lo, hi = math.Max(lo, math.Min(u, v)), math.Min(hi, math.Max(u, v))
	}
	ox, oz := b.X-x, b.Z-z
	a := dx*dx + dz*dz
	c := ox*ox + oz*oz - r*r
	if a < 1e-12 {
		if c > 0 {
			return math.Inf(1)
		}
	} else {
		h := ox*dx + oz*dz
		disc := h*h - a*c
		if disc < 0 {
			return math.Inf(1)
		}
		root := math.Sqrt(disc)
		lo, hi = math.Max(lo, (-h-root)/a), math.Min(hi, (-h+root)/a)
	}
	if lo <= hi {
		return lo
	}
	return math.Inf(1)
}

func shotBox(b projectile, dx, dy, dz float64, body box, bottom, top float64) float64 {
	s, c := math.Sincos(body.a)
	ox, oz := b.X-body.x, b.Z-body.z
	lo, hi := 0., 1.
	clip := func(origin, delta, min, max float64) bool {
		if math.Abs(delta) < 1e-9 {
			return origin >= min && origin <= max
		}
		u, v := (min-origin)/delta, (max-origin)/delta
		lo, hi = math.Max(lo, math.Min(u, v)), math.Min(hi, math.Max(u, v))
		return lo <= hi
	}
	if clip(ox*c-oz*s, dx*c-dz*s, -body.w/2, body.w/2) &&
		clip(ox*s+oz*c, dx*s+dz*c, -body.d/2, body.d/2) && clip(b.Y, dy, bottom, top) {
		return lo
	}
	return math.Inf(1)
}

// Buildings and vehicles stop projectiles but never receive damage. Only the
// launch vehicle is ignored, even if the shooter later changes seats or exits.
func (w *world) shotObstacle(b projectile, dx, dy, dz float64) float64 {
	best := math.Inf(1)
	shotGeometryOnce.Do(func() {
		shotWallTops = make([]float64, len(walls))
		for i, body := range walls {
			shotWallTops[i] = 3.8
			for _, block := range district.Blocks {
				if body.x == block[0] && body.z == block[1] && body.w == block[2] && body.d == block[3] {
					shotWallTops[i] = block[4] + .15
					break
				}
			}
		}
	})
	for i, body := range walls {
		best = math.Min(best, shotBox(b, dx, dy, dz, body, 0, shotWallTops[i]))
	}
	for _, side := range [...]float64{-1, 1} {
		panel := box{doorX + side*(.491+.952*w.Door), doorZ, .99, .114, 0}
		best = math.Min(best, shotBox(b, dx, dy, dz, panel, 0, 2.8))
	}
	for _, pole := range poles {
		best = math.Min(best, shotCylinder(b, dx, dy, dz, pole.x, pole.z, pole.r, 0, 5.5))
	}
	for i, s := range district.Fleet {
		c := w.at(i)
		if c == b.carrier {
			continue
		}
		best = math.Min(best, shotBox(b, dx, dy, dz, box{c.X, c.Z, s.W, s.D, c.Angle}, c.Alt, c.Alt+2.25))
	}
	if dy < 0 && b.Y+dy <= .015 {
		best = math.Min(best, math.Max(0, (.015-b.Y)/dy))
	}
	return best
}

func (w *world) explodeShot(b projectile, hits []weaponContact) []weaponContact {
	w.shotSound("explosion", b)
	appendHit := func(x, y, z float64, p *player, zombie *zombie) {
		d := math.Sqrt((x-b.X)*(x-b.X) + (y-b.Y)*(y-b.Y) + (z-b.Z)*(z-b.Z))
		if d > rocketBlastRadius {
			return
		}
		// Keep splash on this side of an intervening wall or vehicle. Move a
		// fraction inward so an impact exactly on a wall does not cross it.
		check := b
		check.carrier = nil
		length := math.Sqrt(b.VX*b.VX + b.VY*b.VY + b.VZ*b.VZ)
		if length > 0 {
			check.X -= b.VX / length * .02
			check.Y -= b.VY / length * .02
			check.Z -= b.VZ / length * .02
		}
		if w.shotObstacle(check, x-check.X, y-check.Y, z-check.Z) <= 1 {
			return
		}
		spec := *b.spec
		falloff := 1 - .65*clamp(d/rocketBlastRadius, 0, 1)
		spec.Damage = int(math.Round(float64(spec.Damage) * falloff))
		spec.Push *= falloff
		hits = append(hits, weaponContact{to: p, zombie: zombie, direction: math.Atan2(x-b.X, z-b.Z), spec: &spec})
	}
	for _, p := range w.Players {
		if p.HP > 0 && p.GuardUntil <= w.Tick && w.car(p.ID) == nil && w.mount(p.ID) == nil {
			appendHit(p.X, w.combatFloor(p)+p.JumpY+.9, p.Z, p, nil)
		}
	}
	for _, z := range w.Zombies {
		if z.alive() {
			appendHit(z.X, .9, z.Z, nil, z)
		}
	}
	return hits
}

func (w *world) advanceShots(hits []weaponContact) []weaponContact {
	live := w.Shots[:0]
	for _, b := range w.Shots {
		if b.spec == nil || b.spec.Speed <= 0 {
			continue
		}
		first := b.remaining == b.spec.Reach
		if b.pending {
			p := w.playerByID(b.owner)
			if p == nil || p.HP == 0 || !w.canFight(p) || p.Weapon != b.spec.ID || p.Attack != b.attack {
				continue
			}
			if w.Tick < b.LaunchAt {
				live = append(live, b)
				continue
			}
			b.X, b.Y, b.Z = w.shotOrigin(p)
			b.Deck, b.carrier = p.Deck, w.car(p.ID)
			yaw := math.Atan2(b.VX, b.VZ)
			var pitch float64
			if b.pitch != nil {
				pitch = *b.pitch
			} else {
				pitch = math.Atan(w.shotSlope(p, yaw, b.spec))
			}
			horizontal := b.spec.Speed * math.Cos(pitch)
			b.VX, b.VY, b.VZ = math.Sin(yaw)*horizontal, math.Sin(pitch)*b.spec.Speed, math.Cos(yaw)*horizontal
			b.pending = false
			w.shotSound("fire-"+b.Kind, b)
		}
		step := dt * b.spec.Speed
		if first {
			step += .69
		}
		step = math.Min(step, b.remaining)
		dx, dy, dz := b.VX/b.spec.Speed*step, b.VY/b.spec.Speed*step, b.VZ/b.spec.Speed*step
		closest := w.shotObstacle(b, dx, dy, dz)
		var target *player
		var zombieTarget *zombie
		for _, q := range w.Players {
			if q.ID == b.owner || q.HP == 0 || q.GuardUntil > w.Tick || w.car(q.ID) != nil || w.mount(q.ID) != nil {
				continue
			}
			floor := w.combatFloor(q) + q.JumpY
			top := floor + 1.65
			if q.Crouching {
				top -= .44
			}
			if t := shotCylinder(b, dx, dy, dz, q.X, q.Z, radius+.06, floor+.05, top); t < closest {
				closest, target, zombieTarget = t, q, nil
			}
		}
		for _, q := range w.Zombies {
			if !q.alive() {
				continue
			}
			top := 1.65
			if q.Kind == "brute" {
				top = 1.95
			}
			if t := shotCylinder(b, dx, dy, dz, q.X, q.Z, q.tuning().Radius+.06, .05, top); t < closest {
				closest, target, zombieTarget = t, nil, q
			}
		}
		fraction := math.Min(closest, 1)
		b.X += dx * fraction
		b.Y += dy * fraction
		b.Z += dz * fraction
		b.remaining -= step * fraction
		impact := closest <= 1 || math.Max(math.Abs(b.X), math.Abs(b.Z)) > district.Half
		if impact || b.remaining <= 0 {
			if b.Kind == "rocket" {
				hits = w.explodeShot(b, hits)
			} else if target != nil {
				hits = append(hits, weaponContact{to: target, direction: math.Atan2(b.VX, b.VZ), spec: b.spec})
			} else if zombieTarget != nil {
				hits = append(hits, weaponContact{zombie: zombieTarget, direction: math.Atan2(b.VX, b.VZ), spec: b.spec})
			} else if b.Kind == "bubble" {
				w.sound("pop-bubble", b.X, b.Z)
			} else {
				w.shotSound("impact-"+b.Kind, b)
			}
		} else {
			live = append(live, b)
		}
	}
	w.Shots = live
	return hits
}
