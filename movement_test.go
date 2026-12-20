package main

import (
	"encoding/json"
	"math"
	"testing"
)

func TestCrouchInput(t *testing.T) {
	for _, tc := range []struct {
		name  string
		keys  int
		stick *stickInput
		scale float64
	}{
		{"keyboard", forward | right, nil, 1},
		{"stick", 0, &stickInput{.3, -.4}, .5},
	} {
		t.Run(tc.name, func(t *testing.T) {
			w := fresh()
			p, _ := w.join("walker")
			check := func(keys int, crouched bool, speed float64) {
				t.Helper()
				w.apply(p, command{Type: "input", Keys: tc.keys | keys, Stick: tc.stick})
				advanceCombat(w, 40)
				got := math.Hypot(p.vx, p.vz)
				if p.Crouching != crouched || math.Abs(got-speed*tc.scale) > .01 {
					t.Fatalf("keys %d: crouching=%v speed=%.4f", keys, p.Crouching, got)
				}
			}
			check(1<<8, true, 2.099*.5)
			check(1<<8|sprint, true, 2.099*.5)
			check(sprint, false, 2.099*sprintMultiplier)
		})
	}
}

func TestJumpFromCrouch(t *testing.T) {
	w := fresh()
	p, _ := w.join("jumper")
	checkSnapshot := func(crouching bool, y float64) {
		t.Helper()
		data, err := json.Marshal(p)
		if err != nil {
			t.Fatal(err)
		}
		var state map[string]any
		if err := json.Unmarshal(data, &state); err != nil {
			t.Fatal(err)
		}
		if c, ok := state["Crouching"]; ok != crouching || ok && c != true {
			t.Fatalf("tick %d: want crouching=%v in %s", w.Tick, crouching, data)
		}
		if h, ok := state["JumpY"]; ok != (y > 0) || ok && h != p.JumpY {
			t.Fatalf("tick %d: unexpected JumpY field in %s", w.Tick, data)
		}
		if math.Abs(p.JumpY-y) > 1e-9 {
			t.Fatalf("tick %d: height %.6f, want %.6f", w.Tick, p.JumpY, y)
		}
	}
	checkSnapshot(false, 0)
	w.apply(p, command{Type: "input", Keys: crouch})
	w.step()
	checkSnapshot(true, 0)
	for frame := 1; frame <= 68; frame++ {
		w.apply(p, command{Type: "input", Keys: crouch})
		w.apply(p, command{Type: "jump"})
		w.apply(p, command{Type: "jump"})
		w.step()
		if frame < 60 {
			// The apex is 0.72 m at 300 ms; repeated edges must not extend the arc.
			offset := float64(frame-30) / 100
			checkSnapshot(false, .72-8*offset*offset)
		} else {
			checkSnapshot(true, 0)
		}
	}
	if len(w.Sounds) != 0 {
		t.Fatalf("jump sounds are client-side: %v", w.Sounds)
	}
	w.apply(p, command{Type: "jump"})
	w.step()
	checkSnapshot(false, .0472)
}

func TestJumpLandingInput(t *testing.T) {
	for _, tc := range []struct {
		name     string
		startKey int
		endKey   int
		expire   bool
	}{
		{"released in air", crouch, 0, false},
		{"pressed in air", 0, crouch, false},
		{"input expired in air", crouch, 0, true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			w := fresh()
			p, _ := w.join("landing")
			w.apply(p, command{Type: "input", Keys: tc.startKey, Stick: &stickInput{X: .5}})
			advanceCombat(w, 40)
			w.apply(p, command{Type: "jump"})
			if !tc.expire {
				w.apply(p, command{Type: "input", Keys: tc.endKey})
			}
			advanceCombat(w, 30)
			if p.Crouching || math.Abs(p.JumpY-.72) > 1e-9 || p.stick != nil || p.keys != tc.endKey {
				t.Fatalf("mid-jump input: %+v", p)
			}
			advanceCombat(w, 30)
			if p.JumpY != 0 || p.Crouching != (tc.endKey == crouch) {
				t.Fatalf("landing: %+v", p)
			}
			advanceCombat(w, 40)
			if p.Crouching || p.JumpY != 0 {
				t.Fatal("stale input or automatic re-jump")
			}
		})
	}
}

func TestJumpVehicle(t *testing.T) {
	for _, tc := range []struct {
		name, target string
		x, z         float64
		passenger    bool
	}{
		{"rider", "bike", 1.22, 2.2, false},
		{"driver", "cart", 4.5, -.87, false},
		{"passenger", "cart", 4.5, -.87, true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			w := fresh()
			if tc.passenger {
				driver, _ := w.join("driver")
				w.Cart.Seats[0] = driver.ID
			}
			p, _ := w.join("rider")
			p.X, p.Z = tc.x, tc.z
			board := command{Type: "use", Target: tc.target}
			w.apply(p, command{Type: "input", Keys: crouch})
			w.apply(p, command{Type: "jump"})
			for i := 0; i < 60; i++ {
				w.apply(p, board)
				if w.mount(p.ID) != nil || w.car(p.ID) != nil {
					t.Fatalf("boarded in air on tick %d", i)
				}
				w.step()
			}
			if !p.Crouching || w.apply(p, board) != "" || (w.mount(p.ID) == nil && w.car(p.ID) == nil) {
				t.Fatal("could not board after landing")
			}
			for i := 0; i < 50; i++ {
				w.apply(p, command{Type: "input", Keys: crouch})
				w.apply(p, command{Type: "jump"})
				w.step()
				if p.Crouching || p.JumpY != 0 || p.jumpLandTick != 0 {
					t.Fatal("on-foot posture persisted in vehicle")
				}
			}
		})
	}
}

func TestJumpKnockdown(t *testing.T) {
	w, attacker, p := duel(t, 0)
	p.HP = 1
	w.apply(p, command{Type: "input", Keys: crouch})
	w.apply(p, command{Type: "jump"})
	w.apply(attacker, command{Type: "attack"})
	w.step()
	if p.JumpY <= 0 {
		t.Fatal("expected target in air")
	}
	for i := 0; i < 58 && p.HP > 0; i++ {
		w.step()
	}
	if p.HP != 0 || p.JumpY != 0 || p.Crouching || p.jumpLandTick != 0 {
		t.Fatalf("knockdown did not clear jump on the hit tick: %+v", p)
	}
	for w.Tick < p.DownUntil {
		w.apply(p, command{Type: "jump"})
		w.step()
		if p.Crouching || p.JumpY != 0 {
			t.Fatal("downed player crouched or jumped")
		}
	}
	w.apply(p, command{Type: "jump"})
	w.step()
	if p.HP != maxHP || p.JumpY <= 0 {
		t.Fatal("jump did not recover on revival")
	}
}

func TestJumpBounds(t *testing.T) {
	w := fresh()
	p, _ := w.join("roof")
	d := rooftops[0]
	edge := d.x + d.w/2 - radius - .04
	p.Deck, p.X, p.Z = 1, edge-.1, d.z
	w.apply(p, command{Type: "input", Keys: right | sprint})
	w.apply(p, command{Type: "jump"})
	q, _ := w.join("door")
	q.X, q.Z = doorX, doorZ+.42
	w.apply(q, command{Type: "input", Keys: forward | sprint})
	w.apply(q, command{Type: "jump"})
	for i := 1; i <= 60; i++ {
		w.step()
		if p.Deck != 1 || p.X > edge+1e-9 || q.Z < doorZ+.29 {
			t.Fatalf("jump bypassed roof edge or closed door: deck=%d x=%f z=%f", p.Deck, p.X, q.Z)
		}
		if p.JumpY != q.JumpY || i == 30 && math.Abs(p.JumpY-.72) > 1e-9 {
			t.Fatal("height must be relative to deck")
		}
	}
	if p.JumpY != 0 || math.Abs(p.X-edge) > 1e-9 {
		t.Fatal("did not land at the roof edge")
	}
}
