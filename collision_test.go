package main

import (
	"math"
	"testing"
)

func TestLandmarkCollisionMatchesVisibleFootprints(t *testing.T) {
	w := fresh()
	for _, tc := range []struct {
		name, kind   string
		x, z, s      float64
		width, depth float64
	}{
		{"harbor", "harbor", 0, 112, 1.15, 15.8, 10.2},
		{"ring", "ring", 112, 24, 1.18, 14, 10},
		{"market", "market", -42, -112, 1.12, 16.5, 11.5},
		{"dyke", "dyke", -120, 18, 1.16, 16.5, 10.8},
		{"reservoir", "water", -138, -162, .85, 17, 15},
		{"greenhouse", "greenhouse", 146, 140, .92, 17, 13},
	} {
		t.Run(tc.name, func(t *testing.T) {
			edge := math.Max(tc.width, tc.depth) * tc.s / 2
			q := point{tc.x + edge + radius + .08, tc.z}
			if clearStreet(q, radius) == false {
				t.Fatalf("outside footprint blocked at %.3f,%.3f", q.x, q.z)
			}
			q.x = tc.x + edge - radius*.5
			if clearStreet(q, radius) {
				t.Fatalf("visible base is not solid at %.3f,%.3f", q.x, q.z)
			}
			_ = w
		})
	}
}

func TestAircraftClearsLowInteractionMarkers(t *testing.T) {
	w := fresh()
	c := w.at(4)
	for _, tc := range []struct {
		name    string
		x, z, h float64
	}{
		{"basketball", -8.25, 9.62, 1.7},
		{"fireworks", 1.65, 11.85, 1.7},
		{"fountain", 31, 2, 1.7},
	} {
		if !w.skyClear(c, tc.x, tc.z, tc.h) {
			t.Fatalf("low marker blocks aircraft: %s", tc.name)
		}
	}
}
