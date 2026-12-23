package main

import (
	"math"
	"testing"
)

func TestFullMoonWave(t *testing.T) {
	w := fresh()
	w.Tick = 15 * 60 * 100
	w.moveZombies()
	if !w.FullMoon || w.MoonAt-w.Tick != 30000 || w.zombieCount(true) != 40 || w.spawnZombie("runner", true) != nil {
		t.Fatalf("opening: moon=%v remaining=%d population=%d", w.FullMoon, w.MoonAt-w.Tick, w.zombieCount(true))
	}
	w.retireZombie(w.Zombies[0])
	w.Tick = w.nextSpawn
	w.moveZombies()
	if w.zombieCount(true) != 40 {
		t.Fatal("expected exactly one replacement while the corpse remains visible")
	}
	w.Tick = w.MoonAt - 1
	w.moveZombies()
	if !w.FullMoon || w.zombieCount(true) != 40 {
		t.Fatal("wave ended early")
	}
	w.Tick++
	w.moveZombies()
	if w.FullMoon || w.MoonAt-w.Tick != 60000 {
		t.Fatal("incorrect start time for next full moon")
	}
	for i := 0; i < 10; i++ {
		w.Tick += 100
		w.moveZombies()
	}
	if n := w.zombieCount(true); n != 10 {
		t.Fatalf("daytime population: %d", n)
	}
}

func TestZombiePursuesOccupants(t *testing.T) {
	w := fresh()
	p, _ := w.join("Rider")
	c := &w.Cart
	c.X, c.Z, c.Seats[1] = 0, 8, p.ID
	z := &zombie{ID: 1, Kind: "runner", HP: 40, Z: 13}
	w.FullMoon, w.Zombies, w.nextSpawn = true, []*zombie{z}, 10000
	for i := 0; i < 160; i++ {
		if i < 100 {
			c.Z -= .02
		}
		c.place(p, 1)
		w.Tick++
		w.moveZombies()
		w.attackZombies()
	}
	gap := z.Z - c.Z - c.spec().D/2
	if z.targetID != p.ID || gap < z.tuning().Radius-.001 || gap > .35 || p.HP != maxHP {
		t.Fatalf("moving passenger: target=%d gap=%.2f hp=%d", z.targetID, gap, p.HP)
	}
	// The front seat is out of reach from behind, but exposed from the side.
	z.X, z.Z = p.X+.64, p.Z
	w.attackZombies()
	if p.HP == maxHP {
		t.Fatal("failed to bite a passenger within reach")
	}
	c.vacate(1)
	p.X = z.X
	p.Z += .5
	b := &w.Bikes[0]
	b.Owner, b.X, b.Z = p.ID, p.X, p.Z
	z.X, z.Z, z.Attack = p.X+.5, p.Z, 0
	hp := p.HP
	w.attackZombies()
	if w.nearestZombieTarget(z) != p || p.HP >= hp {
		t.Fatal("a cyclist should be pursued and bitten within reach")
	}
	b.release()
	c.Seats[0] = p.ID
	if w.nearestZombieTarget(z) != p {
		t.Fatal("lost driver")
	}
	p.GuardUntil = w.Tick + 1
	if w.zombieTargetable(p) {
		t.Fatal("spawn protection ignored")
	}
}

func TestMoonSprintClosesLastMeters(t *testing.T) {
	w := fresh()
	p, _ := w.join("Runner")
	p.X, p.Z, w.FullMoon = 0, 5, true
	for kind, spec := range zombieKinds {
		z := &zombie{Kind: kind, HP: spec.HP, Z: 9}
		for i := 0; i < 50; i++ {
			w.Tick++
			w.moveZombie(z, p)
		}
		if math.Abs(9-z.Z-spec.MoonSpeed*.5) > .01 || spec.MoonSpeed <= spec.Speed {
			t.Fatalf("%s slowed down near player: z=%f", kind, z.Z)
		}
	}
}

func TestZombieSteersAfterBlockedStep(t *testing.T) {
	w := fresh()
	w.FullMoon = true // The spawn railing is inside the ordinary safe zone.
	p, _ := w.join("Pilot")
	p.X, p.Z = 0, 5
	z := &zombie{Kind: "walker", HP: 60, X: -3, Z: 3.09, steerYaw: math.Pi, steerAt: 10}
	// An old heading goes straight into the spawn railing. Recover next tick.
	w.moveZombie(z, p)
	w.Tick++
	w.moveZombie(z, p)
	if z.X <= -3 || z.Z <= 3.09 {
		t.Fatalf("failed to steer away from the barrier: (%f, %f)", z.X, z.Z)
	}
}
