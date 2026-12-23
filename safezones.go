package main

import (
	"math"
	"sort"
)

// Shared bounds for ordinary zombie exclusion and player combat protection.
var zombieSafeZones []box
var safeZoneEdges [][4]float64

func initZombieSafeZones() {
	add := func(x, z, width, depth, margin float64) {
		zombieSafeZones = append(zombieSafeZones, box{x, z, width + 2*margin, depth + 2*margin, 0})
	}
	// Convenience store and forecourt, including all four spawn rows.
	add(-1.6, -.9, 8.34, 9, 3)
	for _, s := range line.Sites {
		var left, right, back, front float64
		for _, v := range s.Outline {
			left, right = math.Min(left, v[0]), math.Max(right, v[0])
			back, front = math.Min(back, v[1]), math.Max(front, v[1])
		}
		add(s.X+(left+right)/2, s.Z+(back+front)/2, right-left, front-back, 3)
	}
	for _, id := range []string{"ramen", "arcade", "coffee", "shrine", "pond"} {
		b := district.Places[id]
		add(b[0], b[1], b[2], b[3], 2.25)
	}
	for id, t := range district.Targets {
		// Cover the entire use radius, including freestanding controls.
		add(t[0], t[1], 0, 0, t[2]+.65)
		switch id {
		case "train", "wheel", "cinema", "beacon":
			// Each of these consoles is just off its building's front edge.
			for _, b := range district.Blocks {
				if math.Abs(t[0]-b[0]) <= b[2]/2 && math.Abs(t[1]-b[1]-b[3]/2) <= t[2] {
					add(b[0], b[1], b[2], b[3], 2.25)
				}
			}
		}
	}
	for _, p := range line.Platforms {
		b := p.Bounds
		add((b[0]+b[2])/2, (b[1]+b[3])/2, b[2]-b[0], b[3]-b[1], 1.5)
	}
	for _, p := range transferPosts {
		add(p.x, p.z, 0, 0, 2.25)
	}
	safeZoneEdges = safeZonePerimeter(zombieSafeZones)
}

// Trace the union of the axis-aligned refuges once, using the same bounds
// as combat. Adjacent covered cells have no visible border between them.
func safeZonePerimeter(zones []box) [][4]float64 {
	var xs, zs []float64
	for _, zone := range zones {
		xs = append(xs, zone.x-zone.w/2, zone.x+zone.w/2)
		zs = append(zs, zone.z-zone.d/2, zone.z+zone.d/2)
	}
	unique := func(values []float64) []float64 {
		sort.Float64s(values)
		out := values[:0]
		for _, value := range values {
			if len(out) == 0 || value != out[len(out)-1] {
				out = append(out, value)
			}
		}
		return out
	}
	xs, zs = unique(xs), unique(zs)
	if len(xs) < 2 || len(zs) < 2 {
		return nil
	}
	width, depth := len(xs)-1, len(zs)-1
	covered := make([]bool, width*depth)
	for _, zone := range zones {
		x0, x1 := sort.SearchFloat64s(xs, zone.x-zone.w/2), sort.SearchFloat64s(xs, zone.x+zone.w/2)
		z0, z1 := sort.SearchFloat64s(zs, zone.z-zone.d/2), sort.SearchFloat64s(zs, zone.z+zone.d/2)
		for z := z0; z < z1; z++ {
			for x := x0; x < x1; x++ {
				covered[z*width+x] = true
			}
		}
	}
	inside := func(x, z int) bool {
		return x >= 0 && x < width && z >= 0 && z < depth && covered[z*width+x]
	}
	var edges [][4]float64
	// Merge consecutive exposed cell edges along each grid line.
	for z := 0; z <= depth; z++ {
		start := -1
		for x := 0; x <= width; x++ {
			exposed := x < width && inside(x, z-1) != inside(x, z)
			if exposed && start == -1 {
				start = x
			} else if !exposed && start != -1 {
				edges = append(edges, [4]float64{xs[start], zs[z], xs[x], zs[z]})
				start = -1
			}
		}
	}
	for x := 0; x <= width; x++ {
		start := -1
		for z := 0; z <= depth; z++ {
			exposed := z < depth && inside(x-1, z) != inside(x, z)
			if exposed && start == -1 {
				start = z
			} else if !exposed && start != -1 {
				edges = append(edges, [4]float64{xs[x], zs[start], xs[x], zs[z]})
				start = -1
			}
		}
	}
	return edges
}

// Sweep the whole body. A stationary segment uses the same bounds for
// spawning, targeting and the player's HUD.
func crossesZombieSafeZone(from, to point, r float64) bool {
	for _, b := range zombieSafeZones {
		if math.Min(from.x, to.x) > b.x+b.w/2+r || math.Max(from.x, to.x) < b.x-b.w/2-r ||
			math.Min(from.z, to.z) > b.z+b.d/2+r || math.Max(from.z, to.z) < b.z-b.d/2-r {
			continue
		}
		b.w += 2 * r
		b.d += 2 * r
		if from == to || b.crosses(from, to) {
			return true
		}
	}
	return false
}

func (w *world) inSafeZone(p *player) bool {
	q := point{p.X, p.Z}
	return !w.FullMoon && p.Deck == 0 && crossesZombieSafeZone(q, q, 0) && !w.playerInAir(p)
}
