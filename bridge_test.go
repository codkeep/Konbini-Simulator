package main

import (
	"math"
	"testing"
)

// Drive through both water fixtures using normal steering. Only the initial
// position is set directly; the car must enter and leave on its own wheels.
func TestBridgeDrive(t *testing.T) {
	for _, dir := range []int{-1, 1} {
		w := fresh()
		p, _ := w.join("driver")
		car := w.at(1)
		car.Seats[0] = p.ID
		i := line.Bridge - dir*(bridgeRun+6)
		a, b := line.Track[i], line.Track[i+dir]
		car.X, car.Z, car.Angle = a[0], a[1], math.Atan2(b[0]-a[0], b[1]-a[1])
		w.physics.cars[1].SetTransform(vec(car.X, car.Z), -car.Angle)
		p.stick = &stickInput{Y: -.7}
		for tick := 0; tick < 3200 && (i-line.Bridge)*dir < bridgeRun+4; tick++ {
			goal := line.Track[i+4*dir]
			yaw := math.Atan2(goal[0]-car.X, goal[1]-car.Z)
			p.stick.X = clamp(-turn(yaw-car.Angle)*2.5, -1, 1)
			w.simulate()
			if at := line.Track[i+dir]; math.Hypot(at[0]-car.X, at[1]-car.Z) < .65 {
				i += dir
			}
			if math.Abs(float64(i-line.Bridge)) < 76 && (car.Deck != bridgeDeck || math.Abs(car.Ground-line.Track[i][2]) > .4) {
				t.Fatalf("lost bridge at %d: %+v", i, car)
			}
		}
		if (i-line.Bridge)*dir < bridgeRun+4 || car.Deck != 0 {
			t.Fatalf("direction %d blocked at %d: %+v", dir, i, car)
		}
	}
}

func TestBridgeLayers(t *testing.T) {
	w := fresh()
	p, _ := w.join("walker")
	b := &w.Bikes[0]
	for i := line.Bridge - bridgeRun - 2; i <= line.Bridge+bridgeRun+2; i++ {
		a, next := line.Track[i], line.Track[i+1]
		q := point{a[0], a[1]}
		if got := w.walkBounds(p, q); got != q {
			t.Fatalf("walker blocked at %d: %v", i, got)
		}
		if !w.canRide(b, q.x, q.z, math.Atan2(next[0]-q.x, next[1]-q.z)) {
			t.Fatalf("bicycle blocked at %d", i)
		}
		b.Deck = travelDeck(q, b.Deck)
	}
	if p.Deck != 0 || b.Deck != 0 {
		t.Fatal("did not return to street")
	}
	x, z, _ := railPoint(float64(line.Bridge))
	q := point{x, z}
	if clearStreet(q, radius) || travelDeck(q, 0) != 0 || !bridgeClear(q, radius) {
		t.Fatal("bridge and sea layers not independent")
	}
	p.Deck = bridgeDeck
	if !w.landing(q, p) || !w.canDropWeapon(p, q) {
		t.Fatal("bridge blocked dismount or drop")
	}
}

func TestBridgeGuardRails(t *testing.T) {
	w := fresh()
	p, _ := w.join("driver")
	c := w.at(1)
	c.Seats[0] = p.ID
	a, b := line.Track[line.Bridge], line.Track[line.Bridge+1]
	c.X, c.Z, c.Angle = a[0], a[1], math.Atan2(b[0]-a[0], b[1]-a[1])+math.Pi/2
	c.Deck, c.Ground = bridgeDeck, a[2]+.19
	w.physics.cars[1].SetTransform(vec(c.X, c.Z), -c.Angle)
	p.keys = forward
	for i := 0; i < 150; i++ {
		w.simulate()
	}
	if !bridgeClear(point{c.X, c.Z}, 1.55) {
		t.Fatalf("crossed bridge guard: %+v", c)
	}
}

func TestAircraftPathSweepFindsIntermediateObstacles(t *testing.T) {
	w := fresh()
	c := w.at(4)
	c.Alt = 1
	for x0 := -14.; x0 <= 14.; x0 += .5 {
		for z0 := -14.; z0 <= 14.; z0 += .5 {
			probe := *c
			probe.X, probe.Z = x0, z0
			if !w.skyPoseClear(&probe, x0, z0, probe.Alt, probe.Angle) {
				continue
			}
			for x1 := -14.; x1 <= 14.; x1 += .5 {
				for z1 := -14.; z1 <= 14.; z1 += .5 {
					if math.Hypot(x1-x0, z1-z0) < 2 {
						continue
					}
					if !w.skyPoseClear(&probe, x1, z1, probe.Alt, probe.Angle) {
						continue
					}
					steps := int(math.Ceil(math.Hypot(x1-x0, z1-z0) / .12))
					for i := 1; i < steps; i++ {
						fraction := float64(i) / float64(steps)
						if w.skyPoseClear(&probe, x0+(x1-x0)*fraction, z0+(z1-z0)*fraction, probe.Alt, probe.Angle) {
							continue
						}
						if w.skyPathClear(&probe, x1, z1, probe.Alt, probe.Angle) {
							t.Fatal(`aircraft path skipped an intermediate obstacle`)
						}
						return
					}
				}
			}
		}
	}
	t.Fatal(`test map did not expose an intermediate aircraft obstacle`)
}
