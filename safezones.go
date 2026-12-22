package main

import "math"

// AI exclusion areas, not world solids. Players, traffic, shots and the
// full-moon horde still use the actual walls and doors.
var zombieSafeZones []box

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

func (w *world) zombieSafe(p *player) bool {
	q := point{p.X, p.Z}
	return !w.FullMoon && p.Deck == 0 && crossesZombieSafeZone(q, q, 0) && !w.playerInAir(p)
}
