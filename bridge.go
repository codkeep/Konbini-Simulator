package main

import (
	"math"

	b2 "github.com/ByteArena/box2d"
)

// Positive decks are roofs; -1 is the moving train interior. The fixed
// viaduct has its own layer so the quay below remains independently solid.
const (
	bridgeDeck = -2
	bridgeRun  = 89
	bridgeEdge = 2.43 // inside the handrails at +/-2.49 m
	streetMask = 1
	spanMask   = 2
)

type bridgePoint struct {
	side, height float64
	nx, nz       float64
}

// The concrete deck is built in two-metre pieces between even rail samples.
// Project onto the closest piece, but never extend the ramps past their ends.
func bridgeAt(q point) (bridgePoint, bool) {
	start, end := line.Bridge-bridgeRun, line.Bridge+bridgeRun
	a, b := line.Track[start], line.Track[end]
	if q.x < b[0]-6 || q.x > a[0]+6 || q.z < a[1]-6 || q.z > b[1]+6 {
		return bridgePoint{}, false
	}
	best := 36.
	var at bridgePoint
	for i := start; i < end; i += 2 {
		a, b := line.Track[i], line.Track[i+2]
		x, z := q.x-a[0], q.z-a[1]
		if math.Abs(x) > 8 || math.Abs(z) > 8 {
			continue
		}
		u, v := b[0]-a[0], b[1]-a[1]
		length2 := u*u + v*v
		t := (x*u + z*v) / length2
		if i == start && t < 0 || i+2 == end && t > 1 {
			return bridgePoint{}, false
		}
		t = clamp(t, 0, 1)
		dx, dz := x-t*u, z-t*v
		if d2 := dx*dx + dz*dz; d2 < best {
			best = d2
			length := math.Sqrt(length2)
			at = bridgePoint{(x*v - z*u) / length, a[2] + t*(b[2]-a[2]), v / length, -u / length}
		}
	}
	return at, best < 36
}

func travelDeck(q point, previous int) int {
	if at, ok := bridgeAt(q); ok && (previous == bridgeDeck || at.height <= .18 && math.Abs(at.side) < bridgeEdge) {
		return bridgeDeck
	}
	return 0
}

func bridgeClear(q point, padding float64) bool {
	at, ok := bridgeAt(q)
	return ok && math.Abs(at.side)+padding <= bridgeEdge
}

func bridgeFloor(q point) float64 {
	at, _ := bridgeAt(q)
	return at.height + .06
}

func footMask(q point, deck int) uint16 {
	if deck == bridgeDeck {
		return roadMask(deck, bridgeFloor(q))
	}
	return streetMask
}

func (w *world) walkBridge(q point) point {
	for i := 0; i < 3; i++ {
		at, ok := bridgeAt(q)
		if !ok {
			break
		}
		limit := bridgeEdge - radius
		d := clamp(at.side, -limit, limit) - at.side
		q.x, q.z = q.x+at.nx*d, q.z+at.nz*d
		if i == 2 || !w.trafficContact(&q, radius, nil, false, bridgeDeck) {
			break
		}
	}
	return q
}

// Retain the original sea and land fixtures on layer 1. The small shared
// section at either ramp foot lets bodies straddling the transition interact.
func roadMask(deck int, level float64) uint16 {
	if deck != bridgeDeck {
		return streetMask
	}
	if level < .55 {
		return streetMask | spanMask
	}
	return spanMask
}

func setRoadMask(body *b2.B2Body, mask uint16) {
	f := body.GetFixtureList()
	filter := f.GetFilterData()
	if filter.CategoryBits != mask || filter.MaskBits != mask {
		filter.CategoryBits, filter.MaskBits = mask, mask
		f.SetFilterData(filter)
	}
}

func (s *simulation) bridgeRails() {
	for i := line.Bridge - bridgeRun; i < line.Bridge+bridgeRun; i += 2 {
		a, b := line.Track[i], line.Track[i+2]
		u, v := b[0]-a[0], b[1]-a[1]
		length := math.Hypot(u, v)
		for _, side := range [...]float64{-2.49, 2.49} {
			x := (a[0]+b[0])/2 + side*v/length
			z := (a[1]+b[1])/2 - side*u/length
			body := s.body(box{x, z, .12, length + .08, math.Atan2(u, v)}, 0)
			setRoadMask(body, roadMask(bridgeDeck, math.Min(a[2], b[2])))
		}
	}
}
