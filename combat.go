package main

import (
	"math"
	"math/rand"
)

const maxHP = 100
const respawnSeconds = 10

// Keep one randomised starter set near the shop, then deal the other copies
// across shuffled city blocks. Every copy has its own stable pickup index.
func (w *world) scatterWeapons() {
	total := len(district.Weapons) * district.WeaponsPerKind
	w.Weapons = make([]groundWeapon, 0, total)
	w.weaponsDirty = true
	place := func(q point, spacing float64) bool {
		for _, bay := range district.DeliveryBays {
			if math.Hypot(q.x-bay[0], q.z-bay[1]) < 4.8 {
				return false
			}
		}
		if !clearStreet(q, .6) || w.vehicleContact(&q, .6, nil, false) {
			return false
		}
		for _, prop := range w.Props {
			if math.Hypot(q.x-prop.X, q.z-prop.Z) < 1.05 {
				return false
			}
		}
		for _, other := range w.Weapons {
			if math.Hypot(q.x-other.X, q.z-other.Z) < spacing {
				return false
			}
		}
		for _, rail := range line.Track {
			if math.Abs(q.x-rail[0]) < 2.5 && math.Abs(q.z-rail[1]) < 2.5 {
				return false
			}
		}
		spec := &district.Weapons[len(w.Weapons)%len(district.Weapons)]
		w.Weapons = append(w.Weapons, groundWeapon{ID: spec.ID, spec: spec, X: q.x, Z: q.z})
		return true
	}
	for _, i := range rand.Perm(len(district.WeaponZones)) {
		if len(w.Weapons) >= len(district.Weapons) || len(w.Weapons) == total {
			break
		}
		zone := district.WeaponZones[i]
		for _, j := range rand.Perm(len(zone)) {
			if place(point{zone[j][0], zone[j][1]}, 1.5) {
				break
			}
		}
	}
	const side = 11
	edge := district.Half - 12
	jitter := func(cell int) float64 {
		return math.Round(((float64(cell)+rand.Float64())*2*edge/side-edge)*100) / 100
	}
	for pass := 0; pass < 4 && len(w.Weapons) < total; pass++ {
		for _, cell := range rand.Perm(side * side) {
			if len(w.Weapons) == total {
				return
			}
			for try := 0; try < 16; try++ {
				q := point{jitter(cell % side), jitter(cell / side)}
				if math.Hypot(q.x, q.z) > 20 && place(q, 8) {
					break
				}
			}
		}
	}
	if len(w.Weapons) != total {
		panic("insufficient open ground for weapons")
	}
}

func (w *world) ownedWeapon(p *player) *groundWeapon {
	if p.Weapon == "" {
		return nil
	}
	for i := range w.Weapons {
		if w.Weapons[i].Owner == p.ID {
			return &w.Weapons[i]
		}
	}
	if p.Inventory != nil && p.Inventory.ActiveWeapon == p.Weapon {
		for i := range district.Weapons {
			if spec := &district.Weapons[i]; spec.ID == p.Weapon {
				return &groundWeapon{ID: p.Weapon, spec: spec, Owner: p.ID}
			}
		}
	}
	return nil
}

func (w *world) releaseWeapon(p *player) *groundWeapon {
	p.swing, p.Attack, p.aim = nil, 0, nil
	if p.Inventory != nil && p.Inventory.ActiveWeapon != "" {
		p.Weapon, p.Inventory.ActiveWeapon = "", ""
		return nil
	}
	weapon := w.ownedWeapon(p)
	if weapon != nil {
		weapon.Owner = 0
		w.weaponsDirty = true
	}
	p.Weapon = ""
	return weapon
}

func (w *world) dropAtFeet(p *player) {
	if weapon := w.releaseWeapon(p); weapon != nil {
		weapon.X, weapon.Z, weapon.Deck = p.X, p.Z, p.Deck
	}
}

func (w *world) canDropWeapon(p *player, q point) bool {
	const clearance = .33
	if p.Deck == bridgeDeck {
		if !bridgeClear(q, clearance) || w.trafficContact(&q, clearance, nil, false, bridgeDeck) {
			return false
		}
	} else if p.Deck > 0 {
		if !rooftops[p.Deck-1].contains(q, clearance) || w.roofContact(&q, p.Deck, clearance) {
			return false
		}
	} else {
		if p.inside() {
			if q.z > doorZ-clearance-.06 || blocked(&q, clearance, true) {
				return false
			}
		} else if !clearStreet(q, clearance) || w.vehicleContact(&q, clearance, nil, false) {
			return false
		}
		for _, prop := range w.Props {
			if math.Hypot(q.x-prop.X, q.z-prop.Z) < clearance+.41 {
				return false
			}
		}
	}
	for _, other := range w.Weapons {
		if other.Owner == 0 && other.Deck == p.Deck && math.Hypot(q.x-other.X, q.z-other.Z) < .72 {
			return false
		}
	}
	return !w.shielded(point{p.X, p.Z}, q, p.Deck)
}

func (w *world) weaponDropSpot(p *player) (point, bool) {
	// Prefer the facing direction, but allow backing away from a wall or a roof edge.
	for _, step := range [...]float64{0, 1, -1, 2, -2, 3, -3, 4} {
		s, c := math.Sincos(p.facing + step*math.Pi/4)
		q := point{p.X + s*.72, p.Z + c*.72}
		if w.canDropWeapon(p, q) {
			return q, true
		}
	}
	feet := point{p.X, p.Z}
	return feet, w.canDropWeapon(p, feet)
}

func (w *world) dropWeapon(p *player) string {
	if p.Weapon == "" {
		return ""
	}
	if p.HP == 0 || w.Tick < p.stunUntil || w.car(p.ID) != nil || w.mount(p.ID) != nil {
		return ""
	}
	if p.swing != nil {
		return "攻击结束后才能丢下武器"
	}
	if p.Inventory != nil && p.Inventory.ActiveWeapon != "" {
		w.releaseWeapon(p)
		return ""
	}
	weapon := w.ownedWeapon(p)
	if weapon == nil {
		w.releaseWeapon(p)
		return "请先拾取武器"
	}
	spot, ok := w.weaponDropSpot(p)
	if !ok {
		return "这里放不下武器"
	}
	weapon.X, weapon.Z, weapon.Deck = spot.x, spot.z, p.Deck
	w.releaseWeapon(p)
	w.sound("drop", spot.x, spot.z)
	return ""
}

func (w *world) takeWeapon(p *player, index int) string {
	if index < 0 || index >= len(w.Weapons) {
		return "无效的武器"
	}
	if w.car(p.ID) != nil || w.mount(p.ID) != nil {
		return "请先下车"
	}
	if p.Lock > 0 || p.HP == 0 || p.swing != nil {
		return ""
	}
	weapon := &w.Weapons[index]
	if weapon.Owner != 0 {
		return "这件武器已被其他玩家拿走"
	}
	if p.Deck != weapon.Deck || math.Hypot(p.X-weapon.X, p.Z-weapon.Z) > 1.08 ||
		w.shielded(point{p.X, p.Z}, point{weapon.X, weapon.Z}, p.Deck) {
		return "再靠近一点"
	}
	w.dropAtFeet(p)
	weapon.Owner = p.ID
	w.weaponsDirty = true
	p.Weapon = weapon.ID
	advanceTask(p, "collect")
	if weapon.X != p.X || weapon.Z != p.Z {
		p.facing = math.Atan2(weapon.X-p.X, weapon.Z-p.Z)
	}
	p.Lock, p.Reach = .2, .49
	w.sound("pickup", weapon.X, weapon.Z)
	return ""
}

func (w *world) attack(p *player) string {
	return w.attackAimed(p, nil)
}

// A passenger may fight from a vehicle, while the driver keeps control of it.
func (w *world) canFight(p *player) bool {
	if w.mount(p.ID) != nil {
		return false
	}
	if c := w.car(p.ID); c != nil {
		return c.index < 0 || c.seat(p.ID) > 0
	}
	return true
}

// Aim is a world yaw from atan2(dx, dz). A missing aim keeps the
// movement-based controls and aim assist used by older clients.
func (w *world) attackAimed(p *player, aim *float64) string {
	return w.attackDirected(p, aim, nil, false)
}

func (w *world) attackDirected(p *player, aim, pitch *float64, firstPerson bool) string {
	return w.attackCommand(p, command{Aim: aim, Pitch: pitch, FirstPerson: firstPerson})
}

func (w *world) attackCommand(p *player, m command) string {
	aim, pitch, firstPerson := m.Aim, m.Pitch, m.FirstPerson
	if pitch != nil && (math.IsNaN(*pitch) || math.Abs(*pitch) > math.Pi/2) {
		return ""
	}
	if p.HP == 0 || p.Lock > 0 || w.Tick < p.attackAfter || w.Tick < p.stunUntil || p.swing != nil {
		return ""
	}
	if p.Weapon == "" {
		return "请先拾取武器"
	}
	if !w.canFight(p) {
		return "驾驶位不能使用武器"
	}
	weapon := w.ownedWeapon(p)
	if weapon == nil || weapon.spec == nil {
		w.releaseWeapon(p)
		return "请先拾取武器"
	}
	spec := weapon.spec
	if aim != nil && (firstPerson || spec.Speed > 0 || w.car(p.ID) != nil) {
		if math.IsNaN(*aim) || math.Abs(*aim) > math.Pi {
			return ""
		}
		p.facing = *aim
	} else {
		p.facing = p.Angle
		if x, z := p.direction(); x != 0 || z != 0 {
			p.facing = math.Atan2(x, z)
		}
		if spec.Speed > 0 {
			p.facing = w.aimBubble(p, spec.Reach)
		}
	}
	p.swing, p.struck = spec, false
	p.Attack = w.Tick + 1
	p.attackAfter = w.Tick + spec.Cooldown
	p.GuardUntil, p.Reach = 0, 0
	p.healAt = w.Tick + 600
	p.Angle = p.facing
	if spec.Speed > 0 {
		w.queueShot(p, spec, p.Attack+spec.Windup, pitch, m.Sight)
	}
	return ""
}

type weaponContact struct {
	owner     int
	to        *player
	direction float64
	spec      *weaponSpec
	zombie    *zombie
}

func (w *world) stepCombat() {
	// Resolve contacts together so simultaneous strikes can trade regardless of join order.
	var contacts []weaponContact
	for _, p := range w.Players {
		if p.DownUntil != 0 && w.Tick >= p.DownUntil {
			p.HP, p.DownUntil = maxHP, 0
			if p.GuardUntil < w.Tick+200 {
				p.GuardUntil = w.Tick + 200
			}
			p.Lock, p.Hit = 0, 0
		}
		if w.Tick >= p.GuardUntil {
			p.GuardUntil = 0
		}
		if p.HP > 0 && p.HP < maxHP && w.Tick >= p.healAt {
			p.HP += 5
			if p.HP > maxHP {
				p.HP = maxHP
			}
			p.healAt = w.Tick + 50
		}
		spec := p.swing
		if spec == nil {
			continue
		}
		if w.Tick >= p.attackAfter || !w.canFight(p) {
			p.swing, p.Attack = nil, 0
			continue
		}
		frame := w.Tick - p.Attack - spec.Windup
		if spec.Speed > 0 {
			// Queued at acceptance so vehicle placement cannot overwrite the aim.
			continue
		}
		if p.struck || frame < 0 || frame >= spec.Active {
			continue
		}
		if frame == 0 {
			w.sound("swing-"+spec.Kind, p.X, p.Z)
		}
		if target := w.sweep(p, spec, frame); target != nil {
			p.struck = true
			contacts = append(contacts, weaponContact{owner: p.ID, to: target, direction: math.Atan2(target.X-p.X, target.Z-p.Z), spec: spec})
		} else if target := w.sweepZombie(p, spec, frame); target != nil {
			p.struck = true
			contacts = append(contacts, weaponContact{owner: p.ID, direction: math.Atan2(target.X-p.X, target.Z-p.Z), spec: spec, zombie: target})
		}
	}
	contacts = w.advanceShots(contacts)
	for _, c := range contacts {
		if c.to != nil && c.to.HP > 0 {
			w.strike(c.to, c.direction, c.spec)
			if c.to.HP == 0 && c.owner != c.to.ID {
				w.awardKill(c.owner)
			}
		} else if c.zombie != nil && c.zombie.alive() {
			w.sound("hit-"+c.spec.Kind, c.zombie.X, c.zombie.Z)
			w.hurtZombie(c.zombie, c.direction, c.spec, c.owner)
		}
	}
}

func (w *world) canTakeHit(p *player) bool {
	return p.HP > 0 && p.GuardUntil <= w.Tick
}

func (w *world) canTakePvPHit(p *player) bool {
	return w.canTakeHit(p) && !w.inSafeZone(p)
}

// Test the swept slice between two consecutive poses, including the target's radius.
func (w *world) sweep(p *player, spec *weaponSpec, frame int64) *player {
	if w.inSafeZone(p) {
		return nil
	}
	arc := spec.Arc * math.Pi / 180
	step := arc / float64(spec.Active)
	yaw := p.facing + arc/2 - (float64(frame)+.5)*step
	var target *player
	best := math.Inf(1)
	for _, q := range w.Players {
		if q == p || q.Deck != p.Deck || !w.canTakePvPHit(q) || math.Abs(w.combatFloor(p)-w.combatFloor(q)) > 1 {
			continue
		}
		qx, qz := q.X-p.X, q.Z-p.Z
		distance := math.Hypot(qx, qz)
		if distance > spec.Reach+radius || distance >= best {
			continue
		}
		bearing := math.Atan2(qx, qz)
		if distance > .001 && math.Abs(turn(bearing-p.facing)) > math.Pi/2 {
			continue
		}
		delta := math.Max(0, math.Abs(turn(bearing-yaw))-step/2)
		along := clamp(distance*math.Cos(delta), 0, spec.Reach)
		if math.Hypot(distance*math.Sin(delta), distance*math.Cos(delta)-along) > radius || w.shieldedFor(point{p.X, p.Z}, point{q.X, q.Z}, p.Deck, p, q) {
			continue
		}
		best, target = distance, q
	}
	return target
}

func (w *world) sweepZombie(p *player, spec *weaponSpec, frame int64) *zombie {
	if p.Deck != 0 || w.combatFloor(p) > 1 || spec == nil || spec.Speed > 0 {
		return nil
	}
	arc := spec.Arc * math.Pi / 180
	step := arc / float64(spec.Active)
	yaw := p.facing + arc/2 - (float64(frame)+.5)*step
	var target *zombie
	best := math.Inf(1)
	for _, z := range w.Zombies {
		if !z.alive() {
			continue
		}
		distance := math.Hypot(z.X-p.X, z.Z-p.Z)
		if distance > spec.Reach+z.tuning().Radius || distance >= best {
			continue
		}
		bearing := math.Atan2(z.X-p.X, z.Z-p.Z)
		if distance > .001 && math.Abs(turn(bearing-p.facing)) > math.Pi/2 {
			continue
		}
		delta := math.Max(0, math.Abs(turn(bearing-yaw))-step/2)
		along := clamp(distance*math.Cos(delta), 0, spec.Reach)
		if math.Hypot(distance*math.Sin(delta), distance*math.Cos(delta)-along) > z.tuning().Radius || w.shieldedFor(point{p.X, p.Z}, point{z.X, z.Z}, p.Deck, p, nil) {
			continue
		}
		best, target = distance, z
	}
	return target
}

func (w *world) strike(q *player, dir float64, spec *weaponSpec) {
	if !w.canTakeHit(q) {
		return
	}
	q.Hit, q.healAt, q.stunUntil = w.Tick, w.Tick+600, w.Tick+19
	q.swing, q.Attack, q.Reach = nil, 0, 0
	q.Lock = math.Max(q.Lock, .19)
	q.vx, q.vz = math.Sin(dir)*spec.Push, math.Cos(dir)*spec.Push
	q.facing = turn(dir + math.Pi)
	w.sound("hit-"+spec.Kind, q.X, q.Z)
	q.HP -= spec.Damage
	if q.HP <= 0 {
		w.beginRespawn(q)
	}
}

func (w *world) beginRespawn(p *player) {
	w.dropAtFeet(p)
	if b := w.mount(p.ID); b != nil {
		b.release()
	}
	if w.Rail.Riders[p.ID] != nil {
		w.Rail.release(p.ID)
	} else if c := w.car(p.ID); c != nil {
		c.vacate(c.seat(p.ID))
	}
	w.physics.remove(p)
	p.HP, p.DownUntil, p.Lock = 0, w.Tick+respawnSeconds/dt, respawnSeconds
	p.vx, p.vz, p.Walk = 0, 0, 0
	p.keys, p.stick, p.aim = 0, nil, nil
	p.motion = unitMotion{}
	p.resetPosture()
	w.spawnPlayer(p)
	p.saveDirty = true
}

// Segment vs. oriented box, in the box's local coordinates.
func (b box) crosses(p, q point) bool {
	s, c := math.Sincos(b.a)
	x, z, dx, dz := p.x-b.x, p.z-b.z, q.x-p.x, q.z-p.z
	lo, hi := 0., 1.
	clip := func(a, d, half float64) bool {
		if math.Abs(d) < 1e-9 {
			return math.Abs(a) <= half
		}
		u, v := (-half-a)/d, (half-a)/d
		lo, hi = math.Max(lo, math.Min(u, v)), math.Min(hi, math.Max(u, v))
		return lo <= hi
	}
	return clip(x*c-z*s, dx*c-dz*s, b.w/2) && clip(x*s+z*c, dx*s+dz*c, b.d/2)
}

func (w *world) shielded(p, q point, deck int) bool {
	return w.shieldedFor(p, q, deck, nil, nil)
}

func (w *world) shieldedFor(p, q point, deck int, from, to *player) bool {
	var fromCar, toCar *shuttle
	if from != nil {
		fromCar = w.car(from.ID)
	}
	if to != nil {
		toCar = w.car(to.ID)
	}
	for i := 0; i <= len(w.Fleet); i++ {
		c := w.at(i)
		if c == fromCar || c == toCar {
			continue
		}
		s := c.spec()
		if c.Deck == deck && !c.airborne() && (box{c.X, c.Z, s.W, s.D, c.Angle}).crosses(p, q) {
			return true
		}
	}
	if deck != 0 {
		return false
	}
	for _, b := range walls {
		if b.crosses(p, q) {
			return true
		}
	}
	for _, side := range [...]float64{-1, 1} {
		panel := box{doorX + side*(.491+.952*w.Door), doorZ, .99, .114, 0}
		if panel.crosses(p, q) {
			return true
		}
	}
	dx, dz := q.x-p.x, q.z-p.z
	for _, b := range poles {
		t := clamp(((b.x-p.x)*dx+(b.z-p.z)*dz)/math.Max(1e-9, dx*dx+dz*dz), 0, 1)
		if math.Hypot(p.x+t*dx-b.x, p.z+t*dz-b.z) <= b.r {
			return true
		}
	}
	return false
}
