package main

import "math"

type projectile struct {
	ID, Deck     int
	X, Z, VX, VZ float64
	owner        int
	remaining    float64
	spec         *weaponSpec
}

func (w *world) canHit(id, deck int, q *player) bool {
	return q.ID != id && q.Deck == deck && q.HP > 0 && q.GuardUntil <= w.Tick && w.car(q.ID) == nil && w.mount(q.ID) == nil
}

// A small aim assist for eight-way keys. The projectile never tracks after launch.
func (w *world) aimBubble(p *player, reach float64) float64 {
	yaw, best := p.facing, 12*math.Pi/180
	for _, q := range w.Players {
		dx, dz := q.X-p.X, q.Z-p.Z
		if !w.canHit(p.ID, p.Deck, q) || math.Hypot(dx, dz) > reach {
			continue
		}
		angle := math.Atan2(dx, dz)
		delta := math.Abs(turn(angle - p.facing))
		if delta < best && !w.shielded(point{p.X, p.Z}, point{q.X, q.Z}, p.Deck) {
			yaw, best = angle, delta
		}
	}
	return yaw
}

func (w *world) fireBubble(p *player, s *weaponSpec) {
	w.nextShot++
	x, z := math.Sincos(p.facing)
	w.Shots = append(w.Shots, projectile{ID: w.nextShot, Deck: p.Deck, X: p.X, Z: p.Z, VX: x * s.Speed, VZ: z * s.Speed, owner: p.ID, remaining: s.Reach, spec: s})
	w.sound("fire-bubble", p.X, p.Z)
}

func (w *world) advanceShots(hits []weaponContact) []weaponContact {
	live := w.Shots[:0]
	for _, b := range w.Shots {
		step := dt * b.spec.Speed
		// Include the path up to the muzzle so a wall at arm's length still stops the shot.
		if b.remaining == b.spec.Reach {
			step += .69
		}
		step = math.Min(step, b.remaining)
		x, z := b.VX/b.spec.Speed, b.VZ/b.spec.Speed
		var target *player
		for _, q := range w.Players {
			dx, dz := q.X-b.X, q.Z-b.Z
			along, side := dx*x+dz*z, dx*z-dz*x
			const r = radius + .09
			if along < 0 || along > step+r || math.Abs(side) > r || !w.canHit(b.owner, b.Deck, q) {
				continue
			}
			if d := math.Max(0, along-math.Sqrt(r*r-side*side)); d <= step {
				target, step = q, d
			}
		}
		from := point{b.X, b.Z}
		b.X += x * step
		b.Z += z * step
		b.remaining -= step
		if w.shielded(from, point{b.X, b.Z}, b.Deck) || math.Max(math.Abs(b.X), math.Abs(b.Z)) > district.Half {
			w.sound("pop-bubble", b.X, b.Z)
		} else if target != nil {
			hits = append(hits, weaponContact{target, math.Atan2(x, z), b.spec})
		} else if b.remaining > 0 {
			live = append(live, b)
		}
	}
	w.Shots = live
	return hits
}
