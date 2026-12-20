package main

import (
	"math"
	"testing"
)

func TestStreetEvents(t *testing.T) {
	for id, spot := range map[string]point{"claw": {5.15, -9.22}, "capsule": {7.28, -9.48}, "hoop": {-8.25, 9.07}, "ramen": {-1.95, -9.64}, "record": {-10.41, .27}, "wish": {11.25, -4.22}, "feed": {8.85, 3.55}, "fireworks": {1.65, 10.97}} {
		t.Run(id, func(t *testing.T) {
			w := fresh()
			a, _ := w.join("A")
			b, _ := w.join("B")
			if !clearStreet(spot, radius) {
				t.Fatal("interaction blocked")
			}
			w.Tick = 124
			cmd := command{Type: "use", Target: id, Tick: 120}
			if w.apply(a, cmd) == "" {
				t.Fatal("remote use")
			}
			a.X, a.Z, b.X, b.Z = spot.x, spot.z, spot.x, spot.z
			if msg := w.apply(a, cmd); msg != "" {
				t.Fatal(msg)
			}
			if w.apply(b, cmd) == "" || w.Street[id].ID != a.ID {
				t.Fatal("double use")
			}
			if id == "claw" && a.Prizes != 1 || id == "hoop" && a.Baskets != 1 || id == "capsule" && a.Toys == 0 || id == "ramen" && a.Meal != w.Tick+3000 {
				t.Fatal("missing reward")
			}
			w.leave(a)
			for i := int64(0); i < duration[id]; i++ {
				w.step()
			}
			if len(w.Street) != 0 {
				t.Fatal("busy after expiry")
			}
			w.Tick = 1020 // off centre, old perfect tick must be ignored
			if msg := w.apply(b, cmd); msg != "" || b.Prizes+b.Baskets != 0 {
				t.Fatal("retry or stale aim", msg)
			}
		})
	}
}

func TestDistrictCircuit(t *testing.T) {
	w := fresh()
	// Leave room under the parked bicycles on the south straight.
	path := []point{{6.2, 6.68}, {-8.76, 6.68}, {-8.76, -7.91}, {6.2, -7.91}, {6.2, 6.68}}
	for i, start := range path[:4] {
		end := path[i+1]
		dx, dz := end.x-start.x, end.z-start.z
		for j := 0; j <= 90; j++ {
			if !w.cartClear(shuttle{X: start.x, Z: start.z, Angle: math.Atan2(dx, dz) + float64(j)*math.Pi/180}) {
				t.Fatal("not enough space to turn", i, j)
			}
		}
		for j := 0; j <= 100; j++ {
			k := float64(j) / 100
			c := shuttle{X: start.x + dx*k, Z: start.z + dz*k, Angle: math.Atan2(dx, dz)}
			if !w.cartClear(c) {
				t.Fatal("blocked lane", i, c)
			}
		}
	}
	if clearStreet(point{district.Half, 0}, radius) || clearStreet(point{11.48, 3.55}, radius) || w.cartClear(shuttle{X: 11, Z: 1}) {
		t.Fatal("outside bounds, pond or pavement")
	}
}
