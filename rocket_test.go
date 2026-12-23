package main

import (
	"math"
	"testing"
)

func TestRocketBodyLifecycle(t *testing.T) {
	w, a, b := duel(t, 9)
	a.X, a.Z, b.X, b.Z = -2, 5, -2, 9
	yaw, pitch := 0., 0.
	before := w.physics.space.GetBodyCount()
	if msg := w.attackDirected(a, &yaw, &pitch, true); msg != "" {
		t.Fatal(msg)
	}
	advanceCombat(w, a.swing.Windup)
	if len(w.Shots) != 0 || len(w.windups) != 1 {
		t.Fatal("unexpected replicated windup")
	}
	advanceCombat(w, 1)
	if len(w.Shots) != 1 || w.Shots[0].body == nil || !w.Shots[0].body.IsBullet() || w.physics.space.GetBodyCount() != before+1 {
		t.Fatal("missing rocket body")
	}
	first := w.Shots[0]
	advanceCombat(w, 1)
	if len(w.Shots) != 1 || w.Shots[0].Z <= first.Z || w.Shots[0].Y >= first.Y {
		t.Fatal("missing physical travel")
	}
	advanceCombat(w, 20)
	wantBodies := before
	if b.HP == 0 {
		wantBodies-- // The downed target now leaves the combat scene immediately.
	}
	if len(w.Shots) != 0 || w.physics.space.GetBodyCount() != wantBodies || b.HP == maxHP {
		t.Fatalf("impact: shots=%d bodies=%d hp=%d", len(w.Shots), w.physics.space.GetBodyCount(), b.HP)
	}
	fires, bursts := 0, 0
	for _, e := range w.Sounds {
		if e.Shot != first.ID {
			continue
		}
		if e.Kind == "fire-rocket" {
			fires++
		}
		if e.Kind == "explosion" {
			bursts++
		}
	}
	if fires != 1 || bursts != 1 {
		t.Fatalf("got %d launches and %d bursts", fires, bursts)
	}
}

func TestRocketCloseCoverAndImpulse(t *testing.T) {
	w, a, b := duel(t, 9)
	a.X, a.Z, b.X, b.Z = doorX, .08, doorX, 1.3
	yaw, pitch := 0., 0.
	if msg := w.attackDirected(a, &yaw, &pitch, true); msg != "" {
		t.Fatal(msg)
	}
	advanceCombat(w, a.swing.Windup+1)
	if len(w.Shots) != 0 || b.HP != maxHP {
		t.Fatal("rocket passed through closed door")
	}
	var hit bool
	for _, e := range w.Sounds {
		if e.Kind == "explosion" && e.Z < doorZ {
			hit = true
		}
	}
	if !hit {
		t.Fatal("missing point-blank impact")
	}
	barrel := w.physics.props[0]
	q := barrel.GetPosition()
	w.blastImpulse(projectile{X: q.X - .7, Y: .46, Z: q.Y})
	velocity := barrel.GetLinearVelocity()
	if velocity.X <= 0 || math.Abs(velocity.Y) > .001 {
		t.Fatal("expected outward impulse", velocity)
	}
}
