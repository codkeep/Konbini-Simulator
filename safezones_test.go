package main

import (
	"math"
	"reflect"
	"testing"
)

func TestZombieSafeZoneCoverage(t *testing.T) {
	w := fresh()
	p, _ := w.join("Visitor")
	check := func(name string, x, z float64) {
		t.Helper()
		p.X, p.Z = x, z
		if !w.inSafeZone(p) || w.zombieTargetable(p) {
			t.Errorf("%s not protected at (%.2f, %.2f)", name, x, z)
		}
	}
	check("spawn", p.X, p.Z)
	check("last row", doorX+4.32, 6.24)
	check("doorstep", doorX, doorZ+.5)
	check("rear wall", -1.6, -6.5)
	for name, spot := range district.Facilities {
		check(name, spot[0], spot[1])
	}
	for _, s := range line.Sites {
		for _, v := range s.Outline {
			check(s.ID, s.X+v[0], s.Z+v[1]+1.5)
		}
		for _, step := range s.Steps {
			check(s.ID, s.X+step[0], s.Z+step[1])
		}
	}
	for name, spot := range district.Targets {
		for _, d := range zombieNavOffsets {
			check(name, spot[0]+float64(d[0])*spot[2], spot[1]+float64(d[1])*spot[2])
		}
	}
	for _, platform := range line.Platforms {
		for _, v := range platform.Outline {
			check("platform", v[0], v[1])
		}
	}
	for _, post := range transferPosts {
		check("transfer", post.x, post.z)
	}
	for _, q := range []point{{17, -17}, {-17, 17}, {doorX, 7}, {-30.5, 65}, {45, 45}} {
		p.X, p.Z = q.x, q.z
		if w.inSafeZone(p) || !w.zombieTargetable(p) {
			t.Errorf("ordinary street protected at %+v", q)
		}
	}
}

func TestZombieSightAndImmediateDisengagement(t *testing.T) {
	w := fresh()
	p, _ := w.join("Sprint")
	z := &zombie{ID: 1, Kind: "runner", HP: 40, X: 17, Z: -34, inbound: true}
	w.Zombies, w.nextSpawn = []*zombie{z}, 10000
	p.X, p.Z = z.X, z.Z+zombieSightRange
	w.step()
	if z.targetID != p.ID || z.inbound || z.Z <= -34 {
		t.Fatal("failed to spot the visible player at the range limit")
	}
	stopped := func() {
		t.Helper()
		x, y := z.X, z.Z
		w.step()
		if z.targetID != 0 || z.steerAt != 0 || z.X != x || z.Z != y {
			t.Fatalf("kept pursuing: target=%d steering=%d pos=(%f,%f)", z.targetID, z.steerAt, z.X, z.Z)
		}
	}
	p.Z = z.Z + zombieSightRange + .01
	stopped()
	p.Z = z.Z + 8
	w.step()
	if z.targetID != p.ID {
		t.Fatal("did not reacquire player")
	}
	// Cut the existing line of sight with a parked car, then put the player
	// inside that same vehicle. Its occupants are visible to the zombie.
	w.Cart.X, w.Cart.Z = z.X, z.Z+4
	w.Tick++
	w.moveZombies()
	if z.targetID != 0 || z.motion.step.LengthSquared() != 0 {
		t.Fatal("kept moving behind cover")
	}
	w.Cart.Seats[1] = p.ID
	w.Cart.place(p, 1)
	if w.nearestZombieTarget(z) != p {
		t.Fatal("lost sight of an occupied vehicle")
	}
	w.Cart.vacate(1)
	// The building at (6,-37) hides the closer player across its facade.
	z.X, z.Z, p.X, p.Z = 6, -32, 6, -42
	if w.nearestZombieTarget(z) != nil {
		t.Fatal("saw through a building")
	}
	other, _ := w.join("Visible")
	other.X, other.Z = 17, -32
	w.Tick++
	w.moveZombies()
	if z.targetID != other.ID || z.X <= 6 {
		t.Fatal("a hidden player displaced the visible target")
	}
	other.GuardUntil = w.Tick + 10
	stopped()
}

func TestZombieBreaksOffAtForecourt(t *testing.T) {
	w := fresh()
	p, _ := w.join("Return")
	z := &zombie{ID: 1, Kind: "runner", HP: 40, X: doorX, Z: 9.35, inbound: true}
	w.Zombies, w.nextSpawn = []*zombie{z}, 10000
	p.Z, p.keys = 7.75, forward|sprint
	w.step()
	if p.SafeZone || z.targetID != p.ID || z.Z >= 9.35 {
		t.Fatal("expected pursuit before reaching the forecourt")
	}
	for i := 0; i < 50 && !p.SafeZone; i++ {
		w.step()
	}
	if !p.SafeZone || z.targetID != 0 || z.motion.step.LengthSquared() != 0 {
		t.Fatal("pursuit did not stop on the entry tick")
	}
	p.keys = 0
	last := z.Z
	for i := 0; i < 60; i++ {
		w.step()
	}
	if z.Z != last || p.HP != maxHP {
		t.Fatal("continued pursuit or damage in the refuge")
	}
	p.stick, p.lastInput = &stickInput{Y: 1}, w.Tick
	for i := 0; i < 30 && p.SafeZone; i++ {
		w.step()
	}
	if p.SafeZone || z.targetID != p.ID || z.Z >= last {
		t.Fatal("visible player was not reacquired on leaving the refuge")
	}
}

func TestZombieSafeZoneSweepsAndBites(t *testing.T) {
	w := fresh()
	p, _ := w.join("Visitor")
	p.Z, w.Tick = 6.55, 500
	for kind, spec := range zombieKinds {
		z := &zombie{Kind: kind, HP: spec.HP, X: p.X, Z: 6.61 + spec.Radius, targetID: p.ID}
		w.Zombies = []*zombie{z}
		from, to := point{z.X, z.Z}, point{z.X, z.Z - .02}
		if w.zombiePathClear(from, to, spec.Radius) || w.zombieShoveClear(from, to, spec.Radius) {
			t.Errorf("%s body entered the forecourt", kind)
		}
		w.attackZombies()
		if p.HP != maxHP || z.Attack != 0 {
			t.Errorf("%s bit a protected player with a stale target", kind)
		}
		w.hurtZombie(z, math.Pi, &weaponSpec{Damage: 1, Push: 5}, p.ID)
		w.hitZombieByVehicle(z, math.Pi, 15, p.ID)
		if z.Z != from.z || z.HP == spec.HP {
			t.Errorf("%s: expected damage without displacement into safety", kind)
		}
		w.FullMoon = true
		if !w.zombiePathClear(from, to, spec.Radius) || !w.zombieShoveClear(from, to, spec.Radius) {
			t.Errorf("%s blocked in full moon", kind)
		}
		w.FullMoon = false
	}
	// Endpoints outside, but the segment clips a corner of the refuge.
	if !crossesZombieSafeZone(point{-9, 6.3}, point{-8.4, 6.9}, 0) {
		t.Fatal("missed a fast glancing crossing")
	}
}

func TestZombieMoonRestoresRefuge(t *testing.T) {
	w := fresh()
	p, _ := w.join("Resident")
	z := &zombie{ID: 4, Kind: "walker", HP: 60, X: p.X, Z: p.Z + .62}
	distant := &zombie{ID: 5, Kind: "runner", HP: 40, X: 17, Z: -34}
	w.nextZombieID, w.Zombies = 5, []*zombie{z, distant}
	w.Tick = w.MoonAt - 1
	z.spawnedAt, distant.spawnedAt = w.Tick, w.Tick
	w.step()
	if !w.FullMoon || p.SafeZone || z.Attack == 0 || p.HP >= maxHP || distant.targetID != p.ID {
		t.Fatal("full moon did not restore local attacks and distant pursuit")
	}
	w.MoonAt = w.Tick + 1
	x, y := distant.X, distant.Z
	w.step()
	if w.FullMoon || !p.SafeZone || z.alive() || z.targetID != 0 || p.Score != 0 {
		t.Fatal("refuge did not recover on the first ordinary tick")
	}
	if !distant.alive() || distant.targetID != 0 || distant.X != x || distant.Z != y {
		t.Fatal("moon pursuit leaked into ordinary time")
	}
}

func TestSafeZoneBlocksPvPMelee(t *testing.T) {
	for _, tc := range []struct {
		name          string
		from, to      float64
		moon, wantHit bool
	}{
		{"inside", 5, 6, false, false},
		{"outbound", 6.2, 7.2, false, false},
		{"inbound", 7.2, 6.2, false, false},
		{"outside", 7.2, 8.2, false, true},
		{"full moon", 5, 6, true, true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			w, a, b := duel(t, 0)
			w.FullMoon, a.Z, b.Z = tc.moon, tc.from, tc.to
			if tc.from > tc.to {
				a.Angle = math.Pi
			}
			if err := w.attack(a); err != "" || a.swing == nil {
				t.Fatalf("could not swing: %q", err)
			}
			for i, cooldown := int64(0), a.swing.Cooldown; i < cooldown; i++ {
				w.Tick++
				w.stepCombat()
			}
			if got := b.HP < maxHP; got != tc.wantHit || (!tc.wantHit && (b.Hit != 0 || b.Lock != 0)) {
				t.Fatalf("target HP=%d, hit=%d, lock=%v", b.HP, b.Hit, b.Lock)
			}
		})
	}
}

func TestSafeZonePvPProjectileFollowsLaunchAndTarget(t *testing.T) {
	for _, tc := range []struct {
		name                              string
		from, to, moveShooter, moveTarget float64
		wantHit                           bool
	}{
		{"launch inside then exit", 5, 9.3, 7.3, 0, false},
		{"target enters before impact", 9.3, 7.2, 0, 6.2, false},
		{"target exits before impact", 9.3, 6.2, 0, 7.2, true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			w, a, b := duel(t, 6)
			w.FullMoon = false
			a.X, a.Z, b.X, b.Z = -2, tc.from, -2, tc.to
			yaw, pitch := 0., 0.
			if tc.from > tc.to {
				yaw = math.Pi
			}
			if err := w.attackDirected(a, &yaw, &pitch, true); err != "" || a.swing == nil {
				t.Fatalf("could not shoot: %q", err)
			}
			step := func(n int64) {
				for i := int64(0); i < n; i++ {
					w.Tick++
					w.stepCombat()
				}
			}
			step(a.swing.Windup + 1)
			if len(w.Shots) != 1 || w.Shots[0].launchedInSafeZone != w.inSafeZone(a) || b.HP != maxHP {
				t.Fatalf("expected a live shot before it reached the target: %v, hp=%d", w.Shots, b.HP)
			}
			if tc.moveShooter != 0 {
				a.Z = tc.moveShooter
			}
			if tc.moveTarget != 0 {
				b.Z = tc.moveTarget
			}
			step(120)
			if (b.HP < maxHP) != tc.wantHit || len(w.Shots) != 0 {
				t.Fatalf("resolved shot: hp=%d, remaining shots=%d", b.HP, len(w.Shots))
			}
		})
	}
}

func TestSafeZoneRocketSplashCanStillHitZombies(t *testing.T) {
	w, a, b := duel(t, 9)
	w.FullMoon = false
	a.X, a.Z, b.X, b.Z = -2, 6, -2, 7.8
	z := &zombie{Kind: "walker", HP: 60, X: -2, Z: 8.8}
	w.Zombies = []*zombie{z}
	shot := projectile{Kind: "rocket", owner: a.ID, spec: w.ownedWeapon(a).spec,
		X: -2, Y: 1, Z: 7.4, launchedInSafeZone: true}
	hits := w.explodeShot(shot, nil)
	if len(hits) != 1 || hits[0].zombie != z {
		t.Fatalf("safe-zone shot should hit only the zombie: %v", hits)
	}
	shot.launchedInSafeZone = false
	hits = w.explodeShot(shot, nil)
	if len(hits) != 2 || hits[0].to != b || hits[1].zombie != z {
		t.Fatalf("outside shot should hit only the unprotected player and zombie: %v", hits)
	}
}

func TestSafeZonePerimeterRemovesInteriorSeams(t *testing.T) {
	zones := []box{{x: 0, z: 0, w: 4, d: 2}, {x: 2, z: 0, w: 4, d: 2}, {x: 1, z: 0, w: 1, d: 1}}
	edges := safeZonePerimeter(zones)
	want := [][4]float64{{-2, -1, 4, -1}, {-2, 1, 4, 1}, {-2, -1, -2, 1}, {4, -1, 4, 1}}
	if !reflect.DeepEqual(edges, want) {
		t.Fatalf("outline has internal seams or missing edges: %v", edges)
	}
}

func TestSafeZonePerimeterMatchesCombatBounds(t *testing.T) {
	if len(safeZoneEdges) == 0 {
		t.Fatal("missing map outline")
	}
	inZone := func(x, z float64) bool {
		q := point{x, z}
		return crossesZombieSafeZone(q, q, 0)
	}
	// Each visible segment must separate an actual protected and unprotected cell.
	for _, e := range safeZoneEdges {
		dx, dz := e[2]-e[0], e[3]-e[1]
		length := math.Hypot(dx, dz)
		if length <= 0 || (dx != 0 && dz != 0) {
			t.Fatalf("invalid edge: %v", e)
		}
		nx, nz := dz/length*1e-7, -dx/length*1e-7
		for sample := 0; sample < 20; sample++ {
			fraction := (float64(sample) + .5) / 20
			x, z := e[0]+fraction*dx, e[1]+fraction*dz
			if inZone(x+nx, z+nz) == inZone(x-nx, z-nz) {
				t.Fatalf("edge %v misses the protected boundary at %v,%v", e, x, z)
			}
		}
	}
}
