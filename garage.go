package main

import "math"

// Delivery is a new instance, never a transfer of a vehicle from the street.
func (w *world) dispatch(p *player, item marketItem) string {
	r := 1.1
	if item.variant >= 0 {
		spec := district.Fleet[item.variant]
		r = math.Max(spec.Rotor, math.Hypot(spec.W, spec.D)/2) + .18
	}
	for _, bay := range district.DeliveryBays {
		x, z := bay[0], bay[1]
		if r > bay[2] || !w.bayClear(point{x, z}, r) {
			continue
		}
		if item.variant < 0 {
			b := bicycle{X: x, Z: z, Proprietor: p.ID, Variant: -item.variant - 1}
			w.Bikes = append(w.Bikes, b)
			w.physics.addBike(b)
		} else {
			c := &shuttle{X: x, Z: z, index: item.variant, Variant: item.variant, Proprietor: p.ID}
			if c.spec().Rotor > 0 && !w.skyClear(c, x, z, 0) {
				continue
			}
			w.Fleet = append(w.Fleet, c)
			w.physics.addCar(c)
		}
		p.activeVehicle = item.ID
		return ""
	}
	return "交付区已满，请稍后再取车"
}
func (w *world) bayClear(q point, r float64) bool {
	if !clearStreet(q, r) || w.vehicleContact(&q, r, nil, false) {
		return false
	}
	// A parked aircraft occupies both light-vehicle slots, even where its
	// fuselage leaves space. The swept rotor must be clear to lift off.
	for _, c := range w.Fleet {
		if rotor := c.spec().Rotor; rotor > 0 && c.Alt < 3 && math.Hypot(q.x-c.X, q.z-c.Z) < r+rotor {
			return false
		}
	}
	for _, peer := range w.Players {
		if math.Hypot(peer.X-q.x, peer.Z-q.z) < r+radius {
			return false
		}
	}
	for _, z := range w.Zombies {
		if math.Hypot(z.X-q.x, z.Z-q.z) < r+.55 {
			return false
		}
	}
	for _, b := range w.Props {
		if math.Hypot(b.X-q.x, b.Z-q.z) < r+.41 {
			return false
		}
	}
	for _, v := range w.Weapons {
		if v.Owner == 0 && math.Hypot(v.X-q.x, v.Z-q.z) < r+.35 {
			return false
		}
	}
	return true
}

// Private vehicles can only be boarded by the account owner. Recall runs
// after dismount or on disconnect and removes the matching physics body.
func (w *world) recall(p *player) {
	if p.activeVehicle == "" {
		return
	}
	s := w.physics
	for i, c := range w.Fleet {
		if c.Proprietor != p.ID {
			continue
		}
		s.space.DestroyBody(s.cars[i+1])
		s.cars = append(s.cars[:i+1], s.cars[i+2:]...)
		w.Fleet = append(w.Fleet[:i], w.Fleet[i+1:]...)
		break
	}
	for i, b := range w.Bikes {
		if b.Proprietor != p.ID {
			continue
		}
		s.space.DestroyBody(s.bikes[i])
		s.bikes = append(s.bikes[:i], s.bikes[i+1:]...)
		w.Bikes = append(w.Bikes[:i], w.Bikes[i+1:]...)
		break
	}
	p.activeVehicle = ""
}
