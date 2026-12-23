package main

import (
	"math"
	"testing"
)

func TestVehicleOccupantDamage(t *testing.T) {
	const x, z = 0., 31.
	for _, tc := range []struct {
		name       string
		vehicle    int
		seat       int
		alt        float64
		vulnerable bool
	}{
		{name: "driver", vehicle: 0, vulnerable: true},
		{name: "coach passenger", vehicle: 2, seat: 1, vulnerable: true},
		{name: "cyclist", vehicle: -2, vulnerable: true},
		{name: "standing tram rider", vehicle: -1, alt: .35, vulnerable: true},
		{name: "seated tram rider", vehicle: -1, seat: 1, alt: .35, vulnerable: true},
		{name: "parked aircraft pilot", vehicle: 4},
		{name: "airborne aircraft passenger", vehicle: 5, seat: 1, alt: 10},
	} {
		t.Run(tc.name, func(t *testing.T) {
			w, a, b := duel(t, 7)
			switch tc.vehicle {
			case -2:
				bike := &w.Bikes[0]
				bike.Owner, bike.X, bike.Z = b.ID, x, z
				b.X, b.Z = x, z
			case -1:
				c := &w.Rail.Cars[0]
				c.X, c.Z, c.Alt, c.Angle, c.Steer = x, z, tc.alt, 0, 0
				r := &railRider{Seat: tc.seat}
				if tc.seat > 0 {
					c.Seats[tc.seat] = b.ID
					pos := c.spec().Seats[tc.seat]
					r.Side, r.Along = pos[0], pos[1]
				}
				w.Rail.Riders[b.ID] = r
				w.Rail.place(b, r)
			default:
				c := w.at(tc.vehicle)
				c.X, c.Z, c.Alt, c.Seats[tc.seat] = x, z, tc.alt, b.ID
				c.place(b, tc.seat)
			}

			a.X, a.Z, a.Angle = b.X-8, b.Z, math.Pi/2
			var pitch *float64 // Legacy yaw-only aim must find and aim up into the cabin.
			if !tc.vulnerable {
				y := math.Atan2(w.aimHeight(b)-w.combatFloor(a)-1.04, 8)
				pitch = &y
			}
			if msg := w.attackDirected(a, &a.Angle, pitch, true); msg != "" {
				t.Fatal(msg)
			}
			for i := 0; i < 18; i++ {
				w.Tick++
				w.stepCombat()
			}
			if (b.HP < maxHP) != tc.vulnerable {
				t.Fatalf("pistol hit: hp=%d, want vulnerable=%v, a=(%.2f,%.2f), b=(%.2f,%.2f), sounds=%+v", b.HP, tc.vulnerable, a.X, a.Z, b.X, b.Z, w.Sounds)
			}

			hits := w.explodeShot(projectile{Kind: "rocket", X: b.X - 2, Y: w.aimHeight(b), Z: b.Z, spec: &district.Weapons[9]}, nil)
			var blasted bool
			for _, hit := range hits {
				if hit.to == b {
					blasted = true
				}
			}
			if blasted != tc.vulnerable {
				t.Fatalf("rocket blast: got hit=%v, want %v", blasted, tc.vulnerable)
			}

			// Enforce protection when applying damage, even with a contact already queued.
			b.HP = maxHP
			w.strike(b, 0, &district.Weapons[0])
			if (b.HP < maxHP) != tc.vulnerable {
				t.Fatalf("resolved contact: hp=%d, want vulnerable=%v", b.HP, tc.vulnerable)
			}
			if !tc.vulnerable {
				w.at(tc.vehicle).vacate(tc.seat)
				w.strike(b, 0, &district.Weapons[0])
				if b.HP == maxHP {
					t.Fatal("player stayed immune after leaving aircraft")
				}
			}
		})
	}
}

func TestMeleeCanHitGroundDriver(t *testing.T) {
	w, a, b := duel(t, 0)
	w.Cart.X, w.Cart.Z, w.Cart.Seats[0] = -2, 12, b.ID
	w.Cart.place(b, 0)
	a.X, a.Z, a.Angle = b.X-1.15, b.Z, math.Pi/2
	if msg := w.attack(a); msg != "" {
		t.Fatal(msg)
	}
	for i := int64(0); i <= district.Weapons[0].Cooldown; i++ {
		w.Tick++
		w.stepCombat()
	}
	if b.HP != maxHP-district.Weapons[0].Damage {
		t.Fatalf("driver HP = %d", b.HP)
	}
}

func TestTramProjectileCover(t *testing.T) {
	w := fresh()
	c := &w.Rail.Cars[0]
	c.X, c.Z, c.Alt, c.Angle, c.Steer = 0, 31, .35, 0, 0
	for _, tc := range []struct {
		height  float64
		blocked bool
	}{
		{height: 1, blocked: true},    // Lower body
		{height: 1.65},                // Windows
		{height: 2.40, blocked: true}, // Roof
	} {
		b := projectile{Kind: "pistol", X: c.X - 3, Y: c.Alt + tc.height, Z: c.Z}
		if blocked := w.shotObstacle(b, 6, 0, 0) <= 1; blocked != tc.blocked {
			t.Errorf("at height %g: got blocked=%v, want %v", tc.height, blocked, tc.blocked)
		}
	}
}
