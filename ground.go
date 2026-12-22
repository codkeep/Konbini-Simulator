package main

import "math"

// Ground transitions in the town are deliberately shallow. Keep this limit
// shared by walking visuals and land vehicles so curbs do not behave like walls.
const (
	lowStepHeight = .34
	pavementLevel = .157
	shopLevel     = .202
)

// Platforms support feet and tyres, never a vertical Box2D barrier. Use the
// same baked contour as the mesh so the curved ends stay clear of the rails.
func platformFloor(x, z float64) float64 {
	for i := range line.Platforms {
		p := &line.Platforms[i]
		b := p.Bounds
		if x < b[0] || z < b[1] || x > b[2] || z > b[3] {
			continue
		}
		inside := false
		j := len(p.Outline) - 1
		for k, u := range p.Outline {
			v := p.Outline[j]
			if (u[1] > z) != (v[1] > z) && x < u[0]+(v[0]-u[0])*(z-u[1])/(v[1]-u[1]) {
				inside = !inside
			}
			j = k
		}
		if inside {
			return p.Height
		}
	}
	return 0
}

func groundLevel(x, z float64) float64 {
	for _, s := range line.Sites {
		for _, a := range s.Steps {
			if math.Abs(x-s.X-a[0]) <= a[2]/2 && math.Abs(z-s.Z-a[1]) <= a[3]/2 {
				return a[4]
			}
		}
	}
	west, east, north, south := district.Roads[0], district.Roads[1], district.Roads[2], district.Roads[3]
	if math.Max(math.Abs(x), math.Abs(z)) < 14 && (x <= west || x >= east || z <= north || z >= south && (x < 2.85 || x > 6.85)) {
		if z > 8.68 && z < 13.91 && x < -3.975 && x > -12.525 {
			return .168
		}
		return pavementLevel
	}
	if x < -7 || x >= 4.12 || z >= 3.05 || z < -5.47 {
		return platformFloor(x, z)
	}
	if x > -5.73 && x < 2.538 && z >= -5.272 && z < .404 {
		return shopLevel
	}
	if math.Abs(x+1.315) < 1.018 && z < .56 && z >= .403 {
		return .217
	}
	if math.Abs(x+1.315) < .947 && z > .548 && z < 1.423 {
		return .185
	}
	return pavementLevel
}

func (w *world) vehicleGround(c *shuttle) float64 {
	if c.Deck == bridgeDeck {
		// The tyres ride the rail heads, not the ground under the span.
		at, _ := bridgeAt(point{c.X, c.Z})
		return at.height + .19
	}
	if c.index < 0 || c.spec().Rotor > 0 || c.Deck != 0 {
		return 0
	}
	s, k := math.Sincos(c.Angle)
	width, depth := c.spec().W*.42, c.spec().D*.42
	levels := [...]float64{
		groundLevel(c.X+k*width+s*depth, c.Z-s*width+k*depth),
		groundLevel(c.X-k*width+s*depth, c.Z+s*width+k*depth),
		groundLevel(c.X+k*width-s*depth, c.Z-s*width-k*depth),
		groundLevel(c.X-k*width-s*depth, c.Z+s*width-k*depth),
	}
	lo, hi := levels[0], levels[0]
	for _, level := range levels[1:] {
		lo, hi = math.Min(lo, level), math.Max(hi, level)
	}
	if hi-lo > lowStepHeight {
		return c.Ground
	}
	return hi
}
