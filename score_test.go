package main

import "testing"

func TestKillRanking(t *testing.T) {
	w, a, b := duel(t, 0)
	c, _ := w.join("C")
	d, _ := w.join("D")
	b.HP, b.healAt = 1, w.Tick+600
	w.attack(a)
	advanceCombat(w, 40)
	if a.Score != 1 || b.Score != 0 || b.HP != 0 {
		t.Fatalf("melee kill: %d:%d hp=%d", a.Score, b.Score, b.HP)
	}
	w.awardKill(d.ID)
	w.awardKill(c.ID)
	w.awardKill(c.ID)
	if c.Rank != 1 || a.Rank != 2 || d.Rank != 3 || b.Rank != 4 || w.Players[0] != a {
		t.Fatal("scores must break ties by join order without reordering the simulation")
	}
	w.leave(c)
	w.Tick = b.DownUntil
	w.stepCombat()
	if b.HP != maxHP || a.Rank != 1 || d.Rank != 2 || b.Rank != 3 || d.Score != 1 {
		t.Fatal("disconnect or respawn broke standings")
	}
}

func TestProjectileKillCredit(t *testing.T) {
	w := fresh()
	a, _ := w.join("A")
	b, _ := w.join("B")
	a.X, a.Z, b.X, b.Z = -1, 5, 1, 5
	z := &zombie{HP: 30, X: 0, Z: 6}
	w.Zombies = []*zombie{z}
	gun := &district.Weapons[7]
	shot := projectile{owner: b.ID, spec: gun, Kind: gun.Kind, Z: 5, Y: 1, VZ: gun.Speed, remaining: gun.Reach}
	w.Shots = append(w.Shots, shot)
	shot.owner = a.ID
	w.Shots = append(w.Shots, shot)
	w.stepCombat()
	if z.alive() || a.Score != 0 || b.Score != 1 {
		t.Fatalf("simultaneous hits: hp=%d scores=%d:%d", z.HP, a.Score, b.Score)
	}
	// Detonate between two players and a new zombie. No point for self damage.
	w.FullMoon = true // Allow PvP in the forecourt for this scoring case.
	a.HP, b.HP, a.healAt, b.healAt = 1, 1, 100, 100
	w.Zombies = append(w.Zombies, &zombie{HP: 10, X: .7, Z: 6})
	rocket := &district.Weapons[9]
	w.Shots = []projectile{{owner: a.ID, spec: rocket, Kind: "rocket", Y: 1, Z: 6, VZ: rocket.Speed, remaining: .01}}
	w.stepCombat()
	if a.HP != 0 || b.HP != 0 || w.zombieCount(true) != 0 || a.Score != 2 || b.Score != 1 {
		t.Fatalf("blast: hp=%d:%d alive=%d scores=%d:%d", a.HP, b.HP, w.zombieCount(true), a.Score, b.Score)
	}
}

func TestVehicleKillCredit(t *testing.T) {
	w := fresh()
	a, _ := w.join("A")
	b, _ := w.join("B")
	c := &w.Cart
	c.Seats[0], c.Seats[1], c.Speed = b.ID, a.ID, 4
	w.Zombies = []*zombie{{HP: 1, X: c.X, Z: c.Z}}
	w.hitZombiesWithVehicles()
	w.hitZombiesWithVehicles()
	if b.Score != 1 || a.Score != 0 {
		t.Fatal("only the driver earns the impact kill")
	}
	c.Seats[0], c.Seats[1] = a.ID, b.ID
	w.Zombies = []*zombie{{HP: 1, X: c.X, Z: c.Z}}
	w.hitZombiesWithVehicles()
	c.vacate(0)
	bike := &w.Bikes[0]
	bike.Owner, bike.Speed = a.ID, 3
	w.Zombies = []*zombie{{HP: 1, X: bike.X, Z: bike.Z}}
	w.hitZombiesWithVehicles()
	if a.Score != 2 || b.Score != 1 {
		t.Fatal("kill ownership did not follow the driver and cyclist")
	}
}
