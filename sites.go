package main

// Ground solids have a matching Box2D footprint. Roof bands only take part
// in 3D sweeps: neither the portico nor the hangar mouth is a ground wall.
type sitePlan struct {
	ID               string
	X, Z             float64
	Approach         [3]float64
	Outline          [][2]float64
	Solids, Overhead [][6]float64
	Steps            [][5]float64
	Bays             [][3]float64
}

type siteVolume struct {
	box
	bottom, top float64
}

var siteBodies []siteVolume
var siteRoofs []siteVolume
var siteHeights = map[box]float64{}

func initSites() {
	for _, s := range line.Sites {
		district.Facilities[s.ID] = s.Approach
		for _, b := range s.Bays {
			district.DeliveryBays = append(district.DeliveryBays, [3]float64{s.X + b[0], s.Z + b[1], b[2]})
		}
		for _, a := range s.Solids {
			b := box{s.X + a[0], s.Z + a[1], a[2], a[3], a[5]}
			walls = append(walls, b)
			siteBodies = append(siteBodies, siteVolume{b, 0, a[4]})
			siteHeights[b] = a[4]
		}
		for _, a := range s.Overhead {
			b := box{s.X + a[0], s.Z + a[1], a[2], a[3], 0}
			roof := siteVolume{b, a[4], a[5]}
			siteBodies = append(siteBodies, roof)
			siteRoofs = append(siteRoofs, roof)
		}
	}
}

func siteFlightClear(body box, alt, rotorHeight, r float64) bool {
	for _, b := range siteBodies {
		if alt >= b.top || alt+rotorHeight+.17 <= b.bottom || body.x < b.x-14 || body.x > b.x+14 || body.z < b.z-14 || body.z > b.z+14 {
			continue
		}
		q := point{body.x, body.z}
		if bodiesOverlap(body, b.box) || (alt+rotorHeight-.15 < b.top && b.push(&q, r)) {
			return false
		}
	}
	return true
}
