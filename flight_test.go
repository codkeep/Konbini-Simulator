package main

import (
	"math"
	"testing"
)

func TestAircraftTakesOffWithAscend(t *testing.T) {
	w := fresh()
	p, _ := w.join("pilot")
	c := w.at(4)
	c.Seats[0] = p.ID
	c.place(p, 0)
	p.Lock = 0
	p.keys = ascend
	p.lastInput = w.Tick + 1000
	for i := 0; i != 160; i++ {
		w.step()
	}
	if c.Alt == 0 {
		t.Fatal(c)
	}
}

func TestKilledPilotRespawnsWhileAircraftFalls(t *testing.T) {
	w, attacker, pilot := duel(t, 7)
	passenger, _ := w.join("passenger")
	c := w.at(4)
	c.Alt = 5
	for _, spot := range []point{{-8, 37}, {8, 37}, {0, 31}, {-70, 45}, {-95, 85}} {
		c.X, c.Z = spot.x, spot.z
		if w.skyPathClear(c, c.X, c.Z, 0, c.Angle) {
			break
		}
	}
	if !w.skyPathClear(c, c.X, c.Z, 0, c.Angle) {
		t.Fatal("no unobstructed landing spot in fixture")
	}
	c.Seats[0], c.Seats[1] = pilot.ID, passenger.ID
	c.place(pilot, 0)
	c.place(passenger, 1)
	pilot.HP, pilot.keys, pilot.healAt = 1, ascend, w.Tick+600
	other := w.at(5)
	other.X, other.Z, other.Alt = c.X-10, pilot.Z-other.spec().Seats[1][1], c.Alt
	other.Seats[1] = attacker.ID
	other.place(attacker, 1)
	attacker.Angle = math.Pi / 2
	// A shot, not direct mutation of the seat or the target's HP, kills the pilot.
	if s := w.attackDirected(attacker, &attacker.Angle, nil, true); s != "" {
		t.Fatal(s)
	}
	for i := 0; i < 30; i++ {
		w.Tick++
		w.stepCombat()
	}
	if pilot.HP != 0 || pilot.DownUntil <= w.Tick || w.car(pilot.ID) != nil || c.Seats[0] != 0 {
		t.Fatalf("pilot not detached and waiting to revive: hp=%d seats=%v sounds=%+v", pilot.HP, c.Seats, w.Sounds)
	}
	other.vacate(1)
	other.X, other.Z, other.Alt = other.spec().X, other.spec().Z, 0
	spawn := point{pilot.X, pilot.Z}
	if pilot.Deck != 0 || math.Abs(spawn.x-doorX) > 4.5 || spawn.z < 3 || spawn.z > 6.5 {
		t.Fatalf("did not respawn near the shop: %+v", spawn)
	}
	initial := c.Alt
	w.apply(pilot, command{Type: "input", Keys: inputMask})
	if pilot.keys != 0 {
		t.Fatal("input was accepted during the countdown")
	}
	for i := 0; i < 250 && c.airborne(); i++ {
		w.step()
		if i == 0 && c.Alt >= initial {
			t.Fatal("aircraft did not start falling on the next tick")
		}
		if c.Seats[1] != passenger.ID || w.car(passenger.ID) != c || passenger.HP != maxHP {
			t.Fatal("living passenger left the aircraft during the fall")
		}
	}
	if c.Alt != 0 || c.Lift != 0 || c.airborne() {
		t.Fatalf("aircraft did not settle at the landing site: %+v", c)
	}
	if pilot.HP != 0 || (point{pilot.X, pilot.Z}) != spawn {
		t.Fatal("pilot moved or revived early")
	}
	if s := w.useVehicle(passenger, "cart", 4); s != "" {
		t.Fatal("passenger could not exit after landing:", s)
	}
	advanceCombat(w, pilot.DownUntil-w.Tick)
	if pilot.HP != maxHP || pilot.GuardUntil <= w.Tick || pilot.DownUntil != 0 {
		t.Fatal("pilot did not revive at the end of the countdown")
	}
}

func TestUnpilotedAircraftAvoidsObstructedDescent(t *testing.T) {
	w := fresh()
	c := w.at(4)
	// The convenience store is not an approved rooftop landing deck.
	c.X, c.Z, c.Alt = -1.44, -1.21, 10
	if !w.skyClear(c, c.X, c.Z, c.Alt) || w.skyClear(c, c.X, c.Z, 0) {
		t.Fatal("expected a clear starting position above a building")
	}
	for i := 0; i < 650 && c.airborne(); i++ {
		w.Tick++
		w.fallAircraft(c)
		if !w.skyClear(c, c.X, c.Z, c.Alt) {
			t.Fatalf("aircraft intersected the scene: %+v", c)
		}
	}
	if c.airborne() || c.X == -1.44 && c.Z == -1.21 {
		t.Fatalf("aircraft did not land away from the obstruction: %+v", c)
	}
}
