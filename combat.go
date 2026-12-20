package main

import "math"

func (w *world) releaseWeapon(p *player) {
	if p.Weapon == "" {
		return
	}
	for i := range w.Weapons {
		if w.Weapons[i].Owner == p.ID {
			w.Weapons[i].Owner = 0
			break
		}
	}
	p.Weapon = ""
}

func (w *world) takeWeapon(p *player, index int) string {
	if index < 0 || index >= len(w.Weapons) {
		return "无效的武器"
	}
	if p.Deck != 0 || w.car(p.ID) != nil || w.mount(p.ID) != nil {
		return "请先下车"
	}
	if p.Weapon != "" {
		return "你已经拿着一件近战武器"
	}
	weapon := &w.Weapons[index]
	if weapon.Owner != 0 {
		return "这件武器已被其他玩家拿走"
	}
	if math.Hypot(p.X-weapon.X, p.Z-weapon.Z) > 1.08 {
		return "再靠近一点"
	}
	weapon.Owner = p.ID
	p.Weapon = weapon.ID
	p.facing = math.Atan2(weapon.X-p.X, weapon.Z-p.Z)
	p.Lock, p.Reach = .2, .49
	w.sound("pickup", weapon.X, weapon.Z)
	return ""
}

func (w *world) attack(p *player) string {
	if p.Weapon == "" {
		return "请先拾取近战武器"
	}
	if w.car(p.ID) != nil || w.mount(p.ID) != nil {
		return "请先下车"
	}
	if w.Tick < p.attackAfter {
		return ""
	}
	weaponIndex := -1
	for i := range w.Weapons {
		if w.Weapons[i].Owner == p.ID {
			weaponIndex = i
			break
		}
	}
	if weaponIndex < 0 {
		p.Weapon = ""
		return "请先拾取近战武器"
	}
	spec := district.Weapons[weaponIndex]
	cooldown := spec.Cooldown
	if cooldown < .25 {
		cooldown = .25
	}
	p.attackAfter = w.Tick + int64(cooldown/dt)
	p.Attack, p.Lock, p.facing = w.Tick, math.Max(p.Lock, .22), p.Angle
	w.sound("swing", p.X, p.Z)
	dx, dz := math.Sin(p.facing), math.Cos(p.facing)
	reach := spec.Reach
	if reach <= 0 {
		reach = 1.3
	}
	var target *player
	best := math.Inf(1)
	for _, q := range w.Players {
		if q == p || q.Deck != p.Deck {
			continue
		}
		qx, qz := q.X-p.X, q.Z-p.Z
		distance := math.Hypot(qx, qz)
		if distance > reach+radius || distance < .001 {
			continue
		}
		if (qx*dx+qz*dz)/distance < .24 {
			continue
		}
		if distance < best {
			best, target = distance, q
		}
	}
	if target == nil {
		return ""
	}
	target.Hit = w.Tick
	target.Lock = math.Max(target.Lock, .52)
	target.vx += dx * 2.4
	target.vz += dz * 2.4
	target.facing = turn(p.facing + math.Pi)
	w.sound("hit", target.X, target.Z)
	return ""
}
