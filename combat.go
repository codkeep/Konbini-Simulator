package main

import (
	"math"
	"math/rand"
)

const maxHP = 100
const respawnSeconds = 10

// One roll per room. Each kind gets a slot, then distinct melee duplicates
// fill the remaining zones. Ownership belongs to the slot rather than the kind.
func (w *world) scatterWeapons() {
	var pool, melee []*weaponSpec
	for i := range district.Weapons {
		s := &district.Weapons[i]
		pool = append(pool, s)
		if s.Speed == 0 {
			melee = append(melee, s)
		}
	}
	zones := district.WeaponZones
	for _, i := range rand.Perm(len(melee)) {
		if len(pool) >= len(zones) {
			break
		}
		pool = append(pool, melee[i])
	}
	if len(pool) != len(zones) {
		panic("weapon pool must fill all zones")
	}
	w.Weapons = make([]groundWeapon, len(pool))
	for i, j := range rand.Perm(len(zones)) {
		zone := zones[j]
		spot := zone[rand.Intn(len(zone))]
		w.Weapons[i] = groundWeapon{ID: pool[i].ID, spec: pool[i], X: spot[0], Z: spot[1]}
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
	return nil
}

func (w *world) releaseWeapon(p *player) {
	p.swing, p.Attack, p.aim = nil, 0, nil
	if weapon := w.ownedWeapon(p); weapon != nil {
		weapon.Owner = 0
	}
	p.Weapon = ""
}

func (w *world) canDropWeapon(p *player, q point) bool {
	const clearance = .33
	if p.Deck != 0 {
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
	weapon := w.ownedWeapon(p)
	if weapon == nil {
		w.releaseWeapon(p)
		return "请先拾取武器"
	}
	spot, ok := w.weaponDropSpot(p)
	if !ok {
		return "这里放不下武器"
	}
	weapon.X, weapon.Z, weapon.Deck, weapon.Owner = spot.x, spot.z, p.Deck, 0
	p.swing, p.Attack, p.Weapon, p.aim = nil, 0, "", nil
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
	w.releaseWeapon(p)
	weapon.Owner = p.ID
	p.Weapon = weapon.ID
	p.facing = math.Atan2(weapon.X-p.X, weapon.Z-p.Z)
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
	for i := range w.Weapons {
		if w.Weapons[i].Owner != p.ID || w.Weapons[i].ID != p.Weapon {
			continue
		}
		spec := w.Weapons[i].spec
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
	w.releaseWeapon(p)
	return "请先拾取武器"
}

type weaponContact struct {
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
			p.HP, p.DownUntil, p.GuardUntil = maxHP, 0, w.Tick+200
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
			contacts = append(contacts, weaponContact{to: target, direction: math.Atan2(target.X-p.X, target.Z-p.Z), spec: spec})
		} else if target := w.sweepZombie(p, spec, frame); target != nil {
			p.struck = true
			contacts = append(contacts, weaponContact{direction: math.Atan2(target.X-p.X, target.Z-p.Z), spec: spec, zombie: target})
		}
	}
	contacts = w.advanceShots(contacts)
	for _, c := range contacts {
		if c.to != nil && c.to.HP > 0 {
			w.strike(c.to, c.direction, c.spec)
		} else if c.zombie != nil && c.zombie.alive() {
			w.sound("hit-"+c.spec.Kind, c.zombie.X, c.zombie.Z)
			w.hurtZombie(c.zombie, c.direction, c.spec)
		}
	}
}

// Test the swept slice between two consecutive poses, including the target's radius.
func (w *world) sweep(p *player, spec *weaponSpec, frame int64) *player {
	arc := spec.Arc * math.Pi / 180
	step := arc / float64(spec.Active)
	yaw := p.facing + arc/2 - (float64(frame)+.5)*step
	var target *player
	best := math.Inf(1)
	for _, q := range w.Players {
		if q == p || q.Deck != p.Deck || q.HP == 0 || q.GuardUntil > w.Tick || math.Abs(w.combatFloor(p)-w.combatFloor(q)) > 1 {
			continue
		}
		qx, qz := q.X-p.X, q.Z-p.Z
		distance := math.Hypot(qx, qz)
		if distance > spec.Reach+radius || distance >= best || w.car(q.ID) != nil || w.mount(q.ID) != nil {
			continue
		}
		bearing := math.Atan2(qx, qz)
		if distance > .001 && math.Abs(turn(bearing-p.facing)) > math.Pi/2 {
			continue
		}
		delta := math.Max(0, math.Abs(turn(bearing-yaw))-step/2)
		along := clamp(distance*math.Cos(delta), 0, spec.Reach)
		if math.Hypot(distance*math.Sin(delta), distance*math.Cos(delta)-along) > radius || w.shieldedFor(point{p.X, p.Z}, point{q.X, q.Z}, p.Deck, p) {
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
		if math.Hypot(distance*math.Sin(delta), distance*math.Cos(delta)-along) > z.tuning().Radius || w.shieldedFor(point{p.X, p.Z}, point{z.X, z.Z}, p.Deck, p) {
			continue
		}
		best, target = distance, z
	}
	return target
}

func (w *world) strike(q *player, dir float64, spec *weaponSpec) {
	q.Hit, q.healAt, q.stunUntil = w.Tick, w.Tick+600, w.Tick+19
	q.swing, q.Attack, q.Reach = nil, 0, 0
	q.Lock = math.Max(q.Lock, .19)
	q.vx, q.vz = math.Sin(dir)*spec.Push, math.Cos(dir)*spec.Push
	q.facing = turn(dir + math.Pi)
	w.sound("hit-"+spec.Kind, q.X, q.Z)
	q.HP -= spec.Damage
	if q.HP <= 0 {
		q.HP, q.DownUntil, q.Lock = 0, w.Tick+respawnSeconds/dt, respawnSeconds
		w.releaseWeapon(q)
	}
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
	return w.shieldedFor(p, q, deck, nil)
}

func (w *world) shieldedFor(p, q point, deck int, shooter *player) bool {
	var carrier *shuttle
	if shooter != nil {
		carrier = w.car(shooter.ID)
	}
	for i, s := range district.Fleet {
		c := w.at(i)
		if c == carrier {
			continue
		}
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
