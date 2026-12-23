package main

import (
	"math"
	"sync"

	b2 "github.com/ByteArena/box2d"
)

const rocketBlastRadius = 4.8

var shotGeometryOnce sync.Once
var shotWallTops []float64

// Public fields are the wire protocol shared with the tracer/rocket renderer.
// Pending shots retain their accepted aim while a moving vehicle places riders.
type projectile struct {
	ID, Deck           int
	Kind               string
	X, Y, Z            float64
	VX, VY, VZ         float64
	owner              int
	focus              float64
	sight              *sightRay
	remaining          float64
	spec               *weaponSpec
	carrier            *shuttle
	LaunchAt           int64
	attack             int64
	pending            bool
	launchedInSafeZone bool
	pitch              *float64
	body               *b2.B2Body
}

func (w *world) shotSound(kind string, b projectile) {
	w.Sounds = append(w.Sounds, sound{Kind: kind, Shot: b.ID, Shooter: b.owner, Focus: b.focus, X: b.X, Y: b.Y, Z: b.Z,
		Angle: math.Atan2(b.VX, b.VZ), Pitch: math.Atan2(b.VY, math.Hypot(b.VX, b.VZ))})
}

func (w *world) combatFloor(p *player) float64 {
	if rider := w.Rail.Riders[p.ID]; rider != nil && rider.Seat == 0 {
		return rider.ground
	}
	if c := w.car(p.ID); c != nil {
		return c.Alt + c.Ground
	}
	if p.Deck == bridgeDeck {
		return bridgeFloor(point{p.X, p.Z})
	}
	if p.Deck > 0 && p.Deck <= len(rooftops) {
		return rooftops[p.Deck-1].height
	}
	return groundLevel(p.X, p.Z)
}

func (w *world) hitFloor(p *player) float64 {
	floor := w.combatFloor(p) + p.JumpY
	if c := w.car(p.ID); c != nil {
		floor += c.spec().SeatLift
	}
	return floor
}

func (w *world) aimHeight(p *player) float64 {
	floor := w.hitFloor(p)
	if w.car(p.ID) != nil || w.mount(p.ID) != nil {
		return floor + 1.38 // Aim at the exposed upper body above the chassis.
	}
	return floor + .9
}

func (w *world) shotOrigin(p *player) (float64, float64, float64) {
	var lift float64
	x, z := p.X, p.Z
	if c := w.car(p.ID); c != nil && c.index >= 0 {
		seat := c.seat(p.ID)
		pos := c.spec().Seats[seat]
		q := c.at(pos[0], pos[1])
		x, z = q.x, q.z
		lift = c.spec().SeatLift
	}
	y := w.combatFloor(p) + lift + p.JumpY + 1.04
	if r := w.Rail.Riders[p.ID]; w.car(p.ID) != nil && (r == nil || r.Seat != 0) {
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
	if !w.inSafeZone(p) {
		for _, q := range w.Players {
			if q != p && q.Deck == p.Deck && w.canTakePvPHit(q) {
				consider(q.X, w.aimHeight(q), q.Z)
			}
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
	if !w.inSafeZone(p) {
		for _, q := range w.Players {
			if q != p && (s.Kind != "bubble" || q.Deck == p.Deck) && w.canTakePvPHit(q) {
				consider(q.X, w.aimHeight(q), q.Z)
			}
		}
	}
	for _, q := range w.Zombies {
		if q.alive() {
			consider(q.X, .9, q.Z)
		}
	}
	return slope
}

// Both points are offsets from the authoritative hand, not world positions.
type sightRay struct{ X, Y, Z, DX, DY, DZ, MX, MY, MZ float64 }

func (w *world) alignMuzzle(b *projectile, ray sightRay) {
	length := math.Sqrt(ray.DX*ray.DX + ray.DY*ray.DY + ray.DZ*ray.DZ)
	if !(length > .99 && length < 1.01 && ray.X*ray.X+ray.Y*ray.Y+ray.Z*ray.Z <= 4) {
		return
	}
	probe := *b
	probe.X, probe.Y, probe.Z = b.X+ray.X, b.Y+ray.Y, b.Z+ray.Z
	r := 0.
	if b.Kind == "rocket" {
		r = rocketRadius
	}
	scale := b.spec.Reach / length
	t, _, _ := w.shotContact(probe, ray.DX*scale, ray.DY*scale, ray.DZ*scale, r)
	scale *= math.Min(t, 1)
	dx, dy, dz := ray.X+ray.DX*scale, ray.Y+ray.DY*scale, ray.Z+ray.DZ*scale
	// A clipped view model must never shoot from inside or beyond cover.
	arm := math.Sqrt(ray.MX*ray.MX + ray.MY*ray.MY + ray.MZ*ray.MZ)
	forward := (ray.MX*ray.DX + ray.MY*ray.DY + ray.MZ*ray.DZ) / length
	limit := 1.65
	if b.Kind == "pistol" || b.Kind == "bubble" {
		limit = 1.12
	}
	if arm > 0 && arm <= limit && forward > 0 && arm*arm-forward*forward < .8*.8 &&
		(dx-ray.MX)*ray.DX+(dy-ray.MY)*ray.DY+(dz-ray.MZ)*ray.DZ > .03 {
		if hit, _, _ := w.shotContact(*b, ray.MX, ray.MY, ray.MZ, r); hit > 1 {
			b.X, b.Y, b.Z = b.X+ray.MX, b.Y+ray.MY, b.Z+ray.MZ
			b.remaining -= arm
			dx, dy, dz = dx-ray.MX, dy-ray.MY, dz-ray.MZ
		}
	}
	if distance := math.Sqrt(dx*dx + dy*dy + dz*dz); distance > .001 {
		b.focus = math.Min(distance, b.remaining)
		k := b.spec.Speed / distance
		b.VX, b.VY, b.VZ = dx*k, dy*k, dz*k
	}
}

func (w *world) queueShot(p *player, s *weaponSpec, launchAt int64, pitch *float64, sight *sightRay) {
	w.nextShot++
	x, y, z := w.shotOrigin(p)
	ux, uz := math.Sincos(p.facing)
	w.windups = append(w.windups, projectile{ID: w.nextShot, Kind: s.Kind, Deck: p.Deck,
		X: x, Y: y, Z: z, VX: ux * s.Speed, VZ: uz * s.Speed, owner: p.ID,
		remaining: s.Reach, spec: s, carrier: w.car(p.ID), LaunchAt: launchAt, attack: p.Attack, pending: true, pitch: pitch, sight: sight})
}

// Kept as the common ranged entry point for older callers.
func (w *world) fireBubble(p *player, s *weaponSpec) {
	w.queueShot(p, s, w.Tick, nil, nil)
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

// Solid scene geometry stops projectiles. Skip the shot's launch vehicle,
// even if the shooter changes seats or exits before the shot lands.
func (w *world) shotObstacle(b projectile, dx, dy, dz float64) float64 {
	return w.sweepObstacles(b, dx, dy, dz, 0)
}

func (w *world) sweepObstacles(b projectile, dx, dy, dz, r float64) float64 {
	best := math.Inf(1)
	shotGeometryOnce.Do(func() {
		shotWallTops = make([]float64, len(walls))
		for i, body := range walls {
			shotWallTops[i] = 3.8
			if height, ok := siteHeights[body]; ok {
				shotWallTops[i] = height
				continue
			}
			for _, bay := range line.Water {
				if body == (box{bay[0], bay[1], bay[2], bay[3], bay[4]}) {
					shotWallTops[i] = -1 // movement boundary, not a wall above water
				}
			}
			for _, lot := range line.Lots {
				if body.x == lot[0] && body.z == lot[1] {
					shotWallTops[i] = 5.6
				}
			}
			for _, block := range district.Blocks {
				if body.x == block[0] && body.z == block[1] && body.w == block[2] && body.d == block[3] {
					shotWallTops[i] = block[4] + .15
					break
				}
			}
		}
	})
	block := func(q box, bottom, top float64) {
		q.w += 2 * r
		q.d += 2 * r
		best = math.Min(best, shotBox(b, dx, dy, dz, q, bottom-r, top+r))
	}
	for i, body := range walls {
		if shotWallTops[i] > 0 {
			block(body, 0, shotWallTops[i])
		}
	}
	block(box{-1.6, -2.015, 9.084, 6.891, 0}, 2.86, 4.003)
	for _, roof := range siteRoofs {
		block(roof.box, roof.bottom, roof.top)
	}
	for _, side := range [...]float64{-1, 1} {
		panel := box{doorX + side*(.491+.952*w.Door), doorZ, .99, .114, 0}
		block(panel, 0, 2.8)
	}
	for _, pole := range poles {
		best = math.Min(best, shotCylinder(b, dx, dy, dz, pole.x, pole.z, pole.r+r, -r, 5.5+r))
	}
	for i := 0; i <= len(w.Fleet); i++ {
		c := w.at(i)
		if c == b.carrier {
			continue
		}
		s := c.spec()
		base := c.Alt + c.Ground
		hull := box{c.X, c.Z, s.W, s.D, c.Angle}
		// Open seats and window bands allow shots through the cabin.
		switch {
		case s.Rotor > 0:
			block(hull, base, base+.78)
			block(hull, base+1.94, base+2.25)
		case s.Model == "coach6" || s.Model == "coach8":
			block(hull, base, base+1.73)
			block(hull, base+2.60, base+3.05)
		default:
			block(hull, base, base+.72)
		}
	}
	for i := range w.Rail.Cars {
		c := &w.Rail.Cars[i]
		if c != b.carrier {
			hull := box{c.X, c.Z, c.spec().W, c.spec().D, c.Angle}
			block(hull, c.Alt-.15, c.Alt+1.26)
			block(hull, c.Alt+2.21, c.Alt+2.78)
		}
	}
	for _, c := range w.Bikes {
		base := 0.
		if c.Deck == bridgeDeck {
			base = bridgeFloor(point{c.X, c.Z})
		}
		block(box{c.X, c.Z, .39, 1.85, c.Angle}, base, base+.75)
	}
	for _, q := range w.Props {
		best = math.Min(best, shotCylinder(b, dx, dy, dz, q.X, q.Z, .366+r, -r, .923+r))
	}
	if b.Kind == "rocket" {
		for _, bridge := range elevatedSurfaces() {
			if math.Abs(b.X-bridge.x) <= math.Abs(dx)+6 && math.Abs(b.Z-bridge.z) <= math.Abs(dz)+6 {
				block(bridge.box, bridge.bottom, bridge.top)
			}
		}
	}
	if dy < 0 && b.Y+dy <= .015+r {
		best = math.Min(best, math.Max(0, (.015+r-b.Y)/dy))
	}
	return best
}

func (w *world) explodeShot(b projectile, hits []weaponContact) []weaponContact {
	w.shotSound("explosion", b)
	w.blastImpulse(b)
	appendHit := func(x, y, z float64, p *player, zombie *zombie) {
		d := math.Sqrt((x-b.X)*(x-b.X) + (y-b.Y)*(y-b.Y) + (z-b.Z)*(z-b.Z))
		if d > rocketBlastRadius {
			return
		}
		// Walls and intervening vehicles block splash. The target's cabin does
		// not absorb the blast for its occupants.
		check := b
		check.carrier = nil
		if p != nil {
			check.carrier = w.car(p.ID)
		}
		// Start on the incoming side of an impact exactly on a wall.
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
		hits = append(hits, weaponContact{owner: b.owner, to: p, zombie: zombie, direction: math.Atan2(x-b.X, z-b.Z), spec: &spec})
	}
	if !b.launchedInSafeZone {
		for _, p := range w.Players {
			if w.canTakePvPHit(p) {
				appendHit(p.X, w.aimHeight(p), p.Z, p, nil)
			}
		}
	}
	for _, z := range w.Zombies {
		if z.alive() {
			appendHit(z.X, .9, z.Z, nil, z)
		}
	}
	return hits
}

func (w *world) shotContact(b projectile, dx, dy, dz, r float64) (float64, *player, *zombie) {
	closest := w.sweepObstacles(b, dx, dy, dz, r)
	var target *player
	var zombieTarget *zombie
	if !b.launchedInSafeZone {
		for _, q := range w.Players {
			if q.ID == b.owner || (b.Kind == "bubble" && b.Deck != q.Deck) || !w.canTakePvPHit(q) {
				continue
			}
			floor := w.hitFloor(q)
			top := floor + 1.65
			if q.Crouching {
				top -= .44
			}
			if t := shotCylinder(b, dx, dy, dz, q.X, q.Z, radius+math.Max(.06, r), floor+.05-r, top+r); t < closest {
				closest, target, zombieTarget = t, q, nil
			}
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
		if t := shotCylinder(b, dx, dy, dz, q.X, q.Z, q.tuning().Radius+math.Max(.06, r), .05-r, top+r); t < closest {
			closest, target, zombieTarget = t, nil, q
		}
	}
	return closest, target, zombieTarget
}

func (w *world) advanceShots(hits []weaponContact) []weaponContact {
	// Accepted aim is private until the muzzle event; cancelled shots never replicate.
	queued := w.windups[:0]
	for _, b := range w.windups {
		if w.Tick >= b.LaunchAt {
			w.Shots = append(w.Shots, b)
		} else {
			queued = append(queued, b)
		}
	}
	w.windups = queued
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
			// Keep the launch-time restriction for the life of the shot.
			b.launchedInSafeZone = w.inSafeZone(p)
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
			if b.sight != nil && b.pitch != nil {
				w.alignMuzzle(&b, *b.sight)
				b.sight = nil
			}
			b.pending = false
			if b.Kind == "rocket" {
				w.launchRocket(&b, p)
			}
			w.shotSound("fire-"+b.Kind, b)
		}
		step := dt * b.spec.Speed
		if first && b.remaining == b.spec.Reach {
			step += .69
		}
		step = math.Min(step, b.remaining)
		dx, dy, dz := b.VX/b.spec.Speed*step, b.VY/b.spec.Speed*step, b.VZ/b.spec.Speed*step
		r := 0.
		if b.body != nil {
			dx, dy, dz, step = b.rocketTravel(first)
			r = rocketRadius
		}
		closest, target, zombieTarget := w.shotContact(b, dx, dy, dz, r)
		fraction := math.Min(closest, 1)
		b.X += dx * fraction
		b.Y += dy * fraction
		b.Z += dz * fraction
		b.remaining -= step * fraction
		if first && b.body != nil {
			b.body.SetTransform(vec(b.X, b.Z), -math.Atan2(b.VX, b.VZ))
		}
		impact := closest <= 1 || math.Max(math.Abs(b.X), math.Abs(b.Z)) > district.Half
		if impact || b.remaining <= 0 {
			if b.Kind == "rocket" {
				if b.body != nil {
					w.physics.space.DestroyBody(b.body)
				}
				hits = w.explodeShot(b, hits)
			} else if target != nil {
				hits = append(hits, weaponContact{owner: b.owner, to: target, direction: math.Atan2(b.VX, b.VZ), spec: b.spec})
			} else if zombieTarget != nil {
				hits = append(hits, weaponContact{owner: b.owner, zombie: zombieTarget, direction: math.Atan2(b.VX, b.VZ), spec: b.spec})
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
