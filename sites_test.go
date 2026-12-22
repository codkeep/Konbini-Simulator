package main

import (
	"math"
	"testing"
)

func TestDriveOutOfHangar(t *testing.T) {
	w := fresh()
	p, _ := w.join("pilot")
	for _, item := range catalog() {
		if item.Shop != "vehicleShop" {
			continue
		}
		t.Run(item.ID, func(t *testing.T) {
			p.Lock, p.keys = 0, 0
			visit(p, "warehouse")
			if msg := w.dispatch(p, item); msg != "" {
				t.Fatal(msg)
			}
			defer w.recall(p)
			var c *shuttle
			var b *bicycle
			var flight bool
			if item.variant >= 0 {
				c = w.at(len(w.Fleet))
				s := c.spec()
				flight = s.Rotor > 0
				if math.Abs(c.X+30.5)+s.W/2 > 4.6 || math.Abs(c.Z-54.5)+s.D/2 > 4.6875 {
					t.Fatal("chassis outside")
				}
				if flight {
					if w.skyPathClear(c, c.X, c.Z, 12, 0) {
						t.Fatal("aircraft can pass through roof")
					}
					if !w.skyPathClear(c, c.X, c.Z, .47, 0) {
						t.Fatal("no lift clearance")
					}
					for j := 0; j <= 72; j++ {
						if !w.skyPoseClear(c, c.X, c.Z, .47, float64(j)*math.Pi/36) {
							t.Fatal("rotor turn blocked", j)
						}
					}
				}
				p.X, p.Z = c.X+s.W/2+.49, c.Z
				if err := w.useVehicle(p, "cart", len(w.Fleet)); err != "" || c.Seats[0] != p.ID {
					t.Fatal("driver seat", err)
				}
			} else {
				b = &w.Bikes[len(w.Bikes)-1]
				p.X, p.Z = b.X+.71, b.Z
				if err := w.useVehicle(p, "bike", len(w.Bikes)-1); err != "" {
					t.Fatal(err)
				}
			}
			p.Lock = 0
			for i := 0; i < 590; i++ {
				p.keys = forward
				if flight && i < 9 {
					p.keys = ascend
				}
				if b != nil {
					w.ride(p, b)
				}
				w.simulate()
				if c != nil {
					c.place(p, 0)
				}
				if c != nil && c.Z >= 69 || b != nil && b.Z >= 69 {
					if flight && !w.skyPathClear(c, c.X, c.Z, 14, c.Angle) {
						t.Fatal("could not climb outside")
					}
					return
				}
			}
			t.Fatalf("did not reach road: %.2f,%.2f", p.X, p.Z)
		})
	}
}

func TestSharedStandClearance(t *testing.T) {
	w := fresh()
	pilot, _ := w.join("pilot")
	rider, _ := w.join("rider")
	visit(pilot, "warehouse")
	visit(rider, "warehouse")
	aircraft := marketItem{ID: "motor-4", variant: 4}
	cycle := marketItem{ID: "bike-0", variant: -1}
	if msg := w.dispatch(pilot, aircraft); msg != "" {
		t.Fatal(msg)
	}
	if w.dispatch(rider, cycle) == "" {
		t.Fatal("bike under rotor")
	}
	w.recall(pilot)
	if msg := w.dispatch(rider, cycle); msg != "" {
		t.Fatal(msg)
	}
	if w.dispatch(pilot, aircraft) == "" {
		t.Fatal("rotor over bike")
	}
	if msg := w.dispatch(pilot, cycle); msg != "" {
		t.Fatal(msg)
	}
	if math.Abs(w.Bikes[len(w.Bikes)-1].X-w.Bikes[len(w.Bikes)-2].X) < 4 {
		t.Fatal("shared slot")
	}
}

func TestFacilityWalkAndGlass(t *testing.T) {
	w := fresh()
	a, _ := w.join("left")
	b, _ := w.join("right")
	for _, s := range line.Sites {
		if s.ID == "warehouse" {
			continue
		}
		for i, p := range []*player{a, b} {
			p.X, p.Z = s.Approach[0]+float64(i)*.72-.36, s.Z+6
			p.keys = forward
			if i == 1 {
				p.keys |= sprint
			}
		}
		for j := 0; j < 409; j++ {
			for _, p := range []*player{a, b} {
				if p.Z > s.Approach[1] {
					w.walk(p)
				}
			}
		}
		for _, p := range []*player{a, b} {
			if !w.facilityAt(p, s.ID) {
				t.Fatal("cannot enter", s.ID, p.X, p.Z)
			}
		}
		a.X, a.Z = s.X-2.7, s.Z+6
		a.vx, a.vz, a.keys = 0, 0, forward|sprint
		if s.ID == "weaponShop" {
			for j := 0; j < 100; j++ {
				w.walk(a)
			}
			if math.Abs(a.Z-s.Z-4.49-.405-radius) > .005 {
				t.Fatal("planter collision", a.Z)
			}
			a.Z = s.Z + 3.76
		}
		for j := 0; j < 230; j++ {
			w.walk(a)
		}
		if a.Z < s.Z+3 || a.Z > s.Z+3.61 {
			t.Fatal("glass collision", s.ID, a.Z)
		}
	}
	for _, a := range [][2]float64{{4.05, .05}, {3.68, .095}, {3.31, .14}, {3, .18}} {
		if got := groundLevel(31, -27.5+a[0]); got != a[1] {
			t.Fatal("step", got)
		}
	}
}
