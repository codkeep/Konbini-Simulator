package main

import (
	"math"
	"testing"
)

func TestAttackAimedFlight(t *testing.T) {
	for _, yaw := range []float64{0, math.Pi / 2, -math.Pi / 2, math.Atan2(-3, -4), math.Pi, -math.Pi} {
		w, a, b := duel(t, 6)
		b.X, b.Z = .7, 10
		w.apply(a, command{Type: "input", Keys: right, Yaw: .41})
		aim := yaw
		if msg := w.apply(a, command{Type: "attack", Aim: &aim}); msg != "" || a.swing == nil || a.Angle != yaw || a.facing != yaw {
			t.Fatalf("aim %v: %q, angle %v, facing %v", yaw, msg, a.Angle, a.facing)
		}
		// A new input or a second attack during windup must not retarget this shot.
		aim = .87
		w.apply(a, command{Type: "input", Keys: left, Yaw: -.25, Aim: &aim})
		w.attackAimed(a, &aim)
		spec := a.swing
		advanceCombat(w, spec.Windup)
		if len(w.Shots) != 0 {
			t.Fatal("shot fired before windup")
		}
		advanceCombat(w, 1)
		if len(w.Shots) != 1 {
			t.Fatalf("aim %v: got %d shots", yaw, len(w.Shots))
		}
		shot := w.Shots[0]
		vx, vz := math.Sin(yaw)*spec.Speed, math.Cos(yaw)*spec.Speed
		if math.Hypot(shot.VX-vx, shot.VZ-vz) > 1e-12 {
			t.Fatalf("aim %v: velocity (%v, %v), want (%v, %v)", yaw, shot.VX, shot.VZ, vx, vz)
		}
	}
}

func TestRangedStrafe(t *testing.T) {
	w, a, _ := duel(t, 6)
	x, z := a.X, a.Z
	zero := 0.0
	w.apply(a, command{Type: "input", Keys: right, Aim: &zero})
	advanceCombat(w, 35)
	if a.X <= x || a.Z != z || a.facing != 0 {
		t.Fatalf("strafe changed aim or direction: %+v", a)
	}
	w.apply(a, command{Type: "drop"})
	w.apply(a, command{Type: "input", Keys: right, Aim: &zero})
	w.step()
	if a.Weapon != "" || a.aim != nil || a.facing != math.Pi/2 {
		t.Fatal("dropped weapon still steering avatar")
	}
}

func TestAttackAimedZeroVsLegacyAssist(t *testing.T) {
	for _, mode := range []string{"zero", "nil", "legacy"} {
		t.Run(mode, func(t *testing.T) {
			w, a, b := duel(t, 6)
			// Inside the 12-degree assist cone but outside a straight shot's radius.
			b.X, b.Z = .7, 10
			switch mode {
			case "zero":
				zero := 0.0
				w.attackAimed(a, &zero)
			case "nil":
				w.attackAimed(a, nil)
			case "legacy":
				w.attack(a)
			}
			advanceCombat(w, 65)
			if hit := b.HP < maxHP; hit != (mode != "zero") {
				t.Fatalf("unexpected hit state, target HP %d", b.HP)
			}
		})
	}
}

func TestAttackAimedRejectsInvalidYaw(t *testing.T) {
	w, a, _ := duel(t, 6)
	a.GuardUntil = w.Tick + 100
	before := *a
	outside := math.Nextafter(math.Pi, math.Inf(1))
	for _, yaw := range []float64{math.NaN(), math.Inf(1), math.Inf(-1), outside, -outside} {
		w.attackAimed(a, &yaw)
		if *a != before || len(w.Shots) != 0 || len(w.Sounds) != 0 {
			t.Fatalf("invalid aim %v changed combat state", yaw)
		}
	}
}

func TestAttackAimedMeleeIgnoresYaw(t *testing.T) {
	for _, yaw := range []float64{math.Pi, math.NaN()} {
		w, a, b := duel(t, 0)
		a.Angle = math.Pi / 2
		w.apply(a, command{Type: "input", Keys: back})
		w.attackAimed(a, &yaw)
		if a.swing == nil || a.facing != 0 {
			t.Fatalf("melee aim %v overrode movement", yaw)
		}
		advanceCombat(w, a.swing.Cooldown)
		if b.HP == maxHP || len(w.Shots) != 0 {
			t.Fatal("expected a melee hit")
		}
	}
}
