package main

import (
	"math"
	"testing"
)

func duel(t *testing.T, index int) (*world, *player, *player) {
	t.Helper()
	w := fresh()
	// The forecourt is a combat area during full moon.
	w.FullMoon = true
	a, _ := w.join("小雨")
	b, _ := w.join("星野")
	a.X, a.Z = w.Weapons[index].X, w.Weapons[index].Z
	if err := w.apply(a, command{Type: "use", Target: "weapon", Vehicle: index}); err != "" {
		t.Fatal(err)
	}
	a.X, a.Z, a.Angle, a.facing = 0, 5, 0, 0
	b.X, b.Z = 0, 6
	advanceCombat(w, 22)
	w.Sounds = nil
	return w, a, b
}

func advanceCombat(w *world, ticks int64) {
	for i := int64(0); i < ticks; i++ {
		w.step()
	}
}

func TestMeleeTimingAndRecovery(t *testing.T) {
	for index, spec := range district.Weapons {
		if spec.Speed > 0 {
			continue
		}
		t.Run(spec.ID, func(t *testing.T) {
			w, a, b := duel(t, index)
			if a.HP != 100 || b.HP != 100 {
				t.Fatal("must spawn at full health")
			}
			w.attack(a)
			start := a.Attack
			advanceCombat(w, spec.Windup)
			w.attack(a)
			if b.HP != 100 || len(w.Sounds) != 0 || a.Attack != start {
				t.Fatal("windup or cooldown ignored")
			}
			advanceCombat(w, spec.Cooldown-spec.Windup)
			if b.HP != 100-spec.Damage || b.Z <= 6 || b.Hit == 0 || a.swing != nil {
				t.Fatalf("strike: %+v", b)
			}
			if len(w.Sounds) != 2 || w.Sounds[0].Kind != "swing-"+spec.Kind || w.Sounds[1].Kind != "hit-"+spec.Kind {
				t.Fatal(w.Sounds)
			}
			advanceCombat(w, b.Hit+599-w.Tick)
			if b.HP != 100-spec.Damage {
				t.Fatal("healed during combat delay")
			}
			advanceCombat(w, 1)
			if b.HP != 105-spec.Damage {
				t.Fatal("missing regeneration")
			}
			advanceCombat(w, 400)
			if b.HP != 100 {
				t.Fatal("not clamped to full health")
			}
		})
	}
}

func TestMeleeMisses(t *testing.T) {
	for _, tc := range []struct {
		name  string
		setup func(*world, *player, *player)
	}{
		{"back", func(_ *world, _, b *player) { b.Z = 4.3 }},
		{"dodged", func(_ *world, _, b *player) { b.Z = 6.9 }},
		{"wall", func(_ *world, a, b *player) { a.X, a.Z, b.X, b.Z = .1, -.62, .1, .86 }},
		{"door", func(_ *world, a, b *player) { a.X, a.Z, b.X, b.Z = doorX, .04, doorX, 1 }},
		{"different floor", func(_ *world, _, b *player) { b.Deck = 1 }},
		{"aircraft above melee reach", func(w *world, _, b *player) {
			w.at(4).Alt, w.at(4).Seats[1] = 8, b.ID
		}},
	} {
		t.Run(tc.name, func(t *testing.T) {
			w, a, b := duel(t, 0)
			w.attack(a)
			tc.setup(w, a, b)
			for i := int64(0); i < district.Weapons[0].Cooldown; i++ {
				w.Tick++
				w.stepCombat()
			}
			if b.HP != 100 || b.Hit != 0 || len(w.Sounds) != 1 || w.Sounds[0].Kind != "swing-bat" {
				t.Fatal(b.HP, w.Sounds)
			}
		})
	}
}

func TestMeleeKnockdownAndExchange(t *testing.T) {
	w, a, b := duel(t, 0)
	b.X, b.Z = 0, 0
	if w.takeWeapon(b, 1) == "" {
		t.Fatal("remote pickup")
	}
	b.X, b.Z = w.Weapons[1].X, w.Weapons[1].Z
	if w.takeWeapon(b, 1) != "" {
		t.Fatal("pickup")
	}
	advanceCombat(w, 21)
	b.X, b.Z = w.Weapons[2].X, w.Weapons[2].Z
	if w.takeWeapon(b, 2) != "" || w.Weapons[1].Owner != 0 || b.Weapon != "wrench" {
		t.Fatal("exchange")
	}
	if item := w.Weapons[1]; item.X != b.X || item.Z != b.Z || item.Deck != b.Deck {
		t.Fatal("exchanged weapon did not land at player's feet")
	}
	advanceCombat(w, 21)
	b.X, b.Z, b.Angle, b.HP = 0, 6, math.Pi, 25
	w.attack(a)
	w.attack(b)
	advanceCombat(w, 40)
	if a.HP != 100 || b.HP != 0 || b.Weapon != "" || w.Weapons[2].Owner != 0 || b.Attack != 0 {
		t.Fatal("strike not interrupted or tool orphaned")
	}
	if w.apply(b, command{Type: "use", Target: "door"}) != "" || w.Open {
		t.Fatal("downed player interacted")
	}
	advanceCombat(w, b.DownUntil-w.Tick)
	if b.HP != 100 || b.DownUntil != 0 || b.GuardUntil <= w.Tick {
		t.Fatal("revive")
	}
	b.X, b.Z = 0, 6
	w.attack(a)
	advanceCombat(w, 70)
	if b.HP != 100 {
		t.Fatal("no revive protection")
	}
}

func TestMeleeTrade(t *testing.T) {
	w, a, b := duel(t, 0)
	b.X, b.Z = w.Weapons[1].X, w.Weapons[1].Z
	w.takeWeapon(b, 1)
	advanceCombat(w, 22)
	b.X, b.Z, b.Angle, b.facing = 0, 6, math.Pi, math.Pi
	w.attack(a)
	// At one metre the bat makes contact on tick 21, the pipe on tick 13.
	advanceCombat(w, 8)
	w.attack(b)
	advanceCombat(w, 40)
	if a.HP != 82 || b.HP != 74 || a.Hit != b.Hit {
		t.Fatalf("expected simultaneous hit, %d:%d, %d:%d", a.HP, b.HP, a.Hit, b.Hit)
	}
}

func TestWeaponZones(t *testing.T) {
	w := fresh()
	for i, zone := range district.WeaponZones {
		if len(zone) < 2 {
			t.Fatal("not enough candidates", i)
		}
		for _, v := range zone {
			pos := point{v[0], v[1]}
			if !clearStreet(pos, .59) || w.vehicleContact(&pos, .59, nil, false) {
				t.Errorf("zone %d: blocked %v", i, v)
			}
		}
	}
	for n := 0; n < 24; n++ {
		w.scatterWeapons()
		seen := map[string]int{}
		for i, a := range w.Weapons {
			seen[a.ID]++
			for _, b := range w.Weapons[:i] {
				if math.Hypot(a.X-b.X, a.Z-b.Z) < 1.5 {
					t.Fatal("stacked weapons", a, b)
				}
			}
		}
		for _, spec := range district.Weapons {
			if seen[spec.ID] != 10 {
				t.Fatalf("expected 10 copies of %s, got %d", spec.ID, seen[spec.ID])
			}
		}
	}
	a, _ := w.join("alpha")
	b, _ := w.join("beta")
	copyIndex := len(w.Weapons) - 1
	for i, item := range w.Weapons[:copyIndex] {
		if item.ID != w.Weapons[copyIndex].ID {
			continue
		}
		a.X, a.Z = item.X, item.Z
		b.X, b.Z = w.Weapons[copyIndex].X, w.Weapons[copyIndex].Z
		if w.takeWeapon(a, i) != "" || w.takeWeapon(b, copyIndex) != "" || a.Weapon != b.Weapon {
			t.Fatal("duplicate pickup")
		}
		w.leave(a)
		advanceCombat(w, 24)
		w.attack(b)
		if w.Weapons[i].Owner != 0 || w.Weapons[copyIndex].Owner != b.ID || b.swing != item.spec {
			t.Fatal("lost duplicate")
		}
		return
	}
	t.Fatal("missing duplicate")
}

func TestWeaponDropAndPickup(t *testing.T) {
	for index := range district.Weapons {
		t.Run(district.Weapons[index].ID, func(t *testing.T) {
			w := fresh()
			a, _ := w.join("alpha")
			b, _ := w.join("beta")
			weapon := &w.Weapons[index]
			a.X, a.Z = weapon.X, weapon.Z
			if err := w.takeWeapon(a, index); err != "" {
				t.Fatal(err)
			}
			oldX, oldZ := weapon.X, weapon.Z
			a.X, a.Z, a.facing = 0, 5, 0
			if err := w.apply(a, command{Type: "drop"}); err != "" {
				t.Fatal(err)
			}
			if a.Weapon != "" || weapon.Owner != 0 || math.Hypot(weapon.X-oldX, weapon.Z-oldZ) < .1 || math.Hypot(weapon.X-a.X, weapon.Z-a.Z) > 1.08 {
				t.Fatalf("weapon was not dropped: player=%q owner=%d pos=(%v,%v)", a.Weapon, weapon.Owner, weapon.X, weapon.Z)
			}
			if len(w.Sounds) == 0 || w.Sounds[len(w.Sounds)-1].Kind != "drop" {
				t.Fatal("missing drop sound", w.Sounds)
			}
			b.X, b.Z = weapon.X, weapon.Z
			if err := w.takeWeapon(b, index); err != "" || b.Weapon != weapon.ID || weapon.Owner != b.ID {
				t.Fatalf("dropped weapon was not pickable: err=%q player=%q owner=%d", err, b.Weapon, weapon.Owner)
			}
			w.apply(a, command{Type: "drop", Vehicle: index})
			if weapon.Owner != b.ID || len(w.Sounds) != 3 {
				t.Fatal("repeated drop affected another player's weapon", w.Sounds)
			}
		})
	}
}

func TestWeaponDropObstacles(t *testing.T) {
	for _, name := range []string{"wall", "roof", "building edge", "bike", "weapon", "shop"} {
		t.Run(name, func(t *testing.T) {
			w, a, b := duel(t, 0)
			switch name {
			case "wall":
				a.X, a.Z, a.facing = -.1, .76, math.Pi
			case "roof":
				d := rooftops[0]
				a.X, a.Z, a.Deck = d.x, d.z+d.d/2-.3, 1
			case "building edge":
				a.Z = district.Half - .29
			case "bike":
				w.Bikes[0].X, w.Bikes[0].Z, w.Bikes[0].Angle = a.X, a.Z+.72, math.Pi/2
			case "weapon":
				w.Weapons[1].X, w.Weapons[1].Z = a.X, a.Z+.72
			case "shop":
				a.X, a.Z = doorX, .1
			}
			if err := w.apply(a, command{Type: "drop"}); err != "" || a.Weapon != "" {
				t.Fatal("could not drop", err)
			}
			item := w.Weapons[0]
			q := point{item.X, item.Z}
			if item.Deck != a.Deck || w.shielded(point{a.X, a.Z}, q, a.Deck) || math.Hypot(q.x-a.X, q.z-a.Z) > 1.08 {
				t.Fatal("unreachable drop", item)
			}
			if name == "roof" {
				b.X, b.Z = q.x, q.z
				if !rooftops[0].contains(q, .33) || w.takeWeapon(b, 0) == "" {
					t.Fatal("drop fell off roof or could be taken from street")
				}
			} else if name == "shop" {
				if q.z >= doorZ || blocked(&q, .33, true) {
					t.Fatal("drop outside shop or on shelf", item)
				}
			} else if !clearStreet(q, .33) || w.vehicleContact(&q, .33, nil, false) || math.Hypot(q.x-w.Weapons[1].X, q.z-w.Weapons[1].Z) < .72 {
				t.Fatal("obstructed drop", item)
			}
			if err := w.takeWeapon(a, 0); err != "" || a.Weapon != item.ID {
				t.Fatal("unable to recover own weapon", err)
			}
		})
	}
}

func TestDropRejectedDuringCombatOrRide(t *testing.T) {
	for _, name := range []string{"swing", "stun", "down", "car", "bike"} {
		t.Run(name, func(t *testing.T) {
			w, a, _ := duel(t, 0)
			switch name {
			case "swing":
				w.attack(a)
			case "stun":
				a.stunUntil = w.Tick + 1
			case "down":
				a.HP = 0
			case "car":
				w.Cart.Seats[0] = a.ID
			case "bike":
				w.Bikes[0].Owner = a.ID
			}
			w.apply(a, command{Type: "drop"})
			if a.Weapon == "" || w.Weapons[0].Owner != a.ID || len(w.Sounds) != 0 {
				t.Fatal("invalid drop accepted")
			}
		})
	}
}

func TestBubbleFlight(t *testing.T) {
	for _, tc := range []string{"hit", "dodge", "wall", "range", "nearest", "different floor", "guard"} {
		t.Run(tc, func(t *testing.T) {
			w, a, b := duel(t, 6)
			a.X, a.Z, b.X, b.Z = -2, 5, -2, 10
			switch tc {
			case "wall":
				a.X, a.Z, b.X, b.Z = doorX, .08, doorX, 1.2
			case "range":
				b.Z = 16.6
			case "different floor":
				b.Deck = 1
			case "guard":
				b.GuardUntil = w.Tick + 300
			case "nearest":
				c, _ := w.join("third")
				c.X, c.Z = -2, 8
			}
			w.attack(a)
			step := func(n int) {
				for i := 0; i < n; i++ {
					w.Tick++
					w.stepCombat()
				}
			}
			step(15)
			if b.HP != 100 || (tc != "wall" && len(w.Shots) != 1) {
				t.Fatal("projectile timing", b.HP, w.Shots)
			}
			if tc == "dodge" {
				b.X += 1.3
			}
			step(110)
			if len(w.Shots) != 0 {
				t.Fatal("expired shot retained")
			}
			if tc == "hit" {
				if b.HP != 84 || b.Hit == 0 || len(w.Sounds) != 2 || w.Sounds[0].Kind != "fire-bubble" || w.Sounds[1].Kind != "hit-bubble" {
					t.Fatal(b.HP, w.Sounds)
				}
			} else if b.HP != 100 {
				t.Fatal("unexpected damage", b.HP)
			}
			if tc == "nearest" && w.Players[2].HP != 84 {
				t.Fatal("passed through first player")
			}
		})
	}
}
