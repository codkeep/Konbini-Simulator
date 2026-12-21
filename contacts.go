package main

import (
	"math"

	b2 "github.com/ByteArena/box2d"
)

// step is voluntary travel this tick. Keep the short, damped push separate
// from steering, combat knockback and the distance that drives footsteps.
type unitMotion struct {
	step, push b2.B2Vec2
	quietUntil int64
}

type unitBody struct {
	p           *player
	z           *zombie
	rider       *railRider
	motion      *unitMotion
	layer       int // -1: train aisle in (side, along), 0: streets, positive: roofs
	radius      float64
	origin, pos b2.B2Vec2
}

func (w *world) resolveUnitContacts() {
	units := w.physics.units[:0]
	for _, p := range w.Players {
		r := w.Rail.Riders[p.ID]
		if p.HP == 0 {
			p.advanceStride(0)
			p.motion = unitMotion{}
			continue
		}
		if (r != nil && r.Seat != 0) || (r == nil && (w.car(p.ID) != nil || w.mount(p.ID) != nil)) {
			p.motion = unitMotion{}
			continue
		}
		b := unitBody{p: p, motion: &p.motion, layer: p.Deck, radius: radius, pos: vec(p.X, p.Z)}
		if r != nil {
			b.rider, b.layer, b.pos = r, -1, vec(r.Side, r.Along)
		}
		units = append(units, b)
	}
	for _, z := range w.Zombies {
		if z.alive() {
			units = append(units, unitBody{z: z, motion: &z.motion, radius: z.tuning().Radius, pos: vec(z.X, z.Z)})
		}
	}
	w.physics.units = units
	for i := range units {
		b := &units[i]
		b.origin = b.pos
		m := b.motion
		if speed2 := m.push.LengthSquared(); speed2 > .0001 {
			// Ease back into forward input after a head-on bump, without
			// suppressing sidesteps, retreat or a combat knockback.
			if inward := -b2.B2Vec2Dot(m.step, m.push); inward > 0 && (b.p == nil || w.Tick >= b.p.stunUntil) {
				soften := math.Min(1, speed2*4)
				b.pos.OperatorPlusInplace(b2.B2Vec2MulScalar(soften*inward/speed2, m.push))
			}
			b.pos.OperatorPlusInplace(b2.B2Vec2MulScalar(dt, m.push))
			m.push.OperatorScalarMulInplace(math.Exp(-11 * dt))
		} else {
			m.push.SetZero()
		}
	}
	// A second pass transfers unresolved pressure away from walls and through
	// small groups. Only touched units need another scene collision query.
	for pass := 0; pass < 2; pass++ {
		for i := range units {
			for j := i + 1; j < len(units); j++ {
				separateUnits(&units[i], &units[j], w.Tick)
			}
		}
		changed := false
		for i := range units {
			b := &units[i]
			if b.pos != b.position() {
				b.constrain(w)
				changed = true
			}
		}
		if !changed {
			break
		}
	}
	for i := range units {
		b := &units[i]
		if b.p != nil {
			d := b.motion.step.Length()
			if d > 0 {
				d = clamp(d+b2.B2Vec2Dot(b2.B2Vec2Sub(b.pos, b.origin), b.motion.step)/d, 0, d)
			}
			b.p.advanceStride(d)
		}
	}
}

func (b *unitBody) position() b2.B2Vec2 {
	if b.rider != nil {
		return vec(b.rider.Side, b.rider.Along)
	}
	if b.p != nil {
		return vec(b.p.X, b.p.Z)
	}
	return vec(b.z.X, b.z.Z)
}

func (b *unitBody) constrain(w *world) {
	q := point{b.pos.X, b.pos.Y}
	switch {
	case b.rider != nil:
		b.rider.moveTo(q.x, q.z)
		w.Rail.place(b.p, b.rider)
	case b.p != nil:
		q = w.walkBounds(b.p, q)
		b.p.X, b.p.Z = q.x, q.z
	case w.zombiePathClear(point{b.z.X, b.z.Z}, q, b.radius):
		b.z.X, b.z.Z = q.x, q.z
	default:
		b.z.steerAt = 0
	}
	b.pos = b.position()
}

func separateUnits(a, b *unitBody, tick int64) {
	if a.layer != b.layer {
		return
	}
	if player, zombie := playerZombiePair(a, b); player != nil {
		separatePlayerZombie(player, zombie, tick)
		return
	}
	n := b2.B2Vec2Sub(a.pos, b.pos)
	gap := a.radius + b.radius + .035
	if n.LengthSquared() >= gap*gap {
		return
	}
	d := n.Normalize()
	if d == 0 {
		// Two riders can board at exactly the same door coordinates.
		n = vec(0, 1)
	}
	// Cancel just the inward part of each step. Sustained input cannot
	// bulldoze an idle character, and tangential movement still slides past.
	inA := math.Max(0, -b2.B2Vec2Dot(a.motion.step, n))
	inB := math.Max(0, b2.B2Vec2Dot(b.motion.step, n))
	closing := inA + inB
	depth := math.Min(gap-d, .065)
	share := b.radius * b.radius / (a.radius*a.radius + b.radius*b.radius)
	correctA := math.Max(0, depth-closing) * share
	if closing > 0 {
		correctA += inA * math.Min(1, depth/closing)
	}
	a.pos.OperatorPlusInplace(b2.B2Vec2MulScalar(correctA, n))
	b.pos.OperatorMinusInplace(b2.B2Vec2MulScalar(depth-correctA, n))
	approach := -b2.B2Vec2Dot(b2.B2Vec2Sub(a.motion.step, b.motion.step), n) / dt
	if a.p != nil || b.p != nil {
		kick := clamp(approach*.55, 0, 2.6)
		a.motion.bump(n, kick*share, tick)
		b.motion.bump(n.OperatorNegate(), kick*(1-share), tick)
	}
}

// playerZombiePair keeps the asymmetric contact response independent of the
// order in which units were assembled into the contact list.
func playerZombiePair(a, b *unitBody) (*unitBody, *unitBody) {
	if a.p != nil && b.z != nil {
		return a, b
	}
	if b.p != nil && a.z != nil {
		return b, a
	}
	return nil, nil
}

func separatePlayerZombie(player, zombie *unitBody, tick int64) {
	n := b2.B2Vec2Sub(player.pos, zombie.pos)
	gap := player.radius + zombie.radius + .035
	if n.LengthSquared() >= gap*gap {
		return
	}
	if n.Normalize() == 0 {
		// Keep coincident contacts deterministic while still separating them.
		n = vec(0, 1)
	}

	depth := math.Min(gap-math.Hypot(player.pos.X-zombie.pos.X, player.pos.Y-zombie.pos.Y), .065)
	if depth <= 0 {
		return
	}

	// Let the zombie take most of the positional correction so the player's
	// movement can open a path through a crowd instead of being fully canceled.
	playerCorrection := depth * .18
	player.pos.OperatorPlusInplace(b2.B2Vec2MulScalar(playerCorrection, n))
	zombie.pos.OperatorMinusInplace(b2.B2Vec2MulScalar(depth-playerCorrection, n))

	approach := -b2.B2Vec2Dot(b2.B2Vec2Sub(player.motion.step, zombie.motion.step), n) / dt
	push := clamp(math.Max(.9, approach*.8), .9, 1.35)
	if tick >= zombie.motion.quietUntil {
		player.motion.bump(n, push*.12, tick)
		zombie.motion.bump(n.OperatorNegate(), push, tick)

		// Pause navigation briefly after a fresh contact impulse so the zombie
		// remains displaced instead of steering straight back into the player.
		if zombie.z.stunUntil < tick+18 {
			zombie.z.stunUntil = tick + 18
		}
		zombie.z.steerAt = 0
	}
}

func (m *unitMotion) bump(normal b2.B2Vec2, speed float64, tick int64) {
	if tick >= m.quietUntil && speed > .08 {
		m.push = b2.B2Vec2MulScalar(math.Min(speed, 1.35), normal)
	}
	m.quietUntil = tick + 25
}
