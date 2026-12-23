package main

import "math"

// A durable fallback for a process restart or an expired live session. Only
// the server captures positions, equipment and timers, never the reconnecting client.
type checkpoint struct {
	X, Z, Angle                 float64
	Deck, HP                    int
	Down, Heal, Meal            int64
	Can, Basket, Paid, Umbrella bool
	Pickup                      string     `json:",omitempty"`
	Rail                        *railRider `json:",omitempty"`
}

func (w *world) checkpoint(p *player) *checkpoint {
	remaining := func(end int64) int64 {
		if end > w.Tick {
			return end - w.Tick
		}
		return 0
	}
	c := &checkpoint{X: p.X, Z: p.Z, Angle: p.Angle, Deck: p.Deck, HP: p.HP,
		Down: remaining(p.DownUntil), Heal: remaining(p.healAt), Meal: remaining(p.Meal),
		Can: p.Can, Basket: p.Basket, Paid: p.Paid, Umbrella: w.Umbrella == p.ID}
	if p.Inventory.ActiveWeapon == "" {
		c.Pickup = p.Weapon
	}
	if rider := w.Rail.Riders[p.ID]; rider != nil {
		r := *rider
		c.Rail = &r
	}
	return c
}

func (w *world) restore(p *player, c *checkpoint) {
	if c == nil {
		return
	}
	p.Angle, p.facing = c.Angle, c.Angle
	p.Can, p.Basket, p.Paid = c.Can, c.Basket, c.Paid
	if c.HP > 0 && c.HP <= maxHP {
		p.HP, p.healAt = c.HP, w.Tick+c.Heal
	} else if c.Down > 0 {
		p.HP, p.DownUntil, p.Lock = 0, w.Tick+c.Down, float64(c.Down)*dt
	}
	if c.Meal > 0 {
		p.Meal = w.Tick + c.Meal
	}
	if c.Umbrella && w.Umbrella == 0 {
		w.Umbrella = p.ID
	}
	// Borrow an available copy only. Never turn a street pickup into a
	// warehouse purchase, take another player's item or trigger a task again.
	if c.Pickup != "" && p.Weapon == "" {
		for i := range w.Weapons {
			weapon := &w.Weapons[i]
			if weapon.ID == c.Pickup && weapon.Owner == 0 {
				weapon.Owner, p.Weapon, w.weaponsDirty = p.ID, weapon.ID, true
				break
			}
		}
	}
	// Resume even older saved countdowns at the convenience-store spawn.
	if p.DownUntil > w.Tick {
		return
	}
	if c.Rail != nil {
		r := &railRider{}
		r.moveTo(c.Rail.Side, c.Rail.Along)
		car := &w.Rail.Cars[r.Car]
		if i := c.Rail.Seat; i > 0 && i < len(car.spec().Seats) && car.Seats[i] == 0 {
			r.Seat, car.Seats[i], r.Side = i, p.ID, c.Rail.Side
		}
		w.Rail.Riders[p.ID] = r
		w.Rail.place(p, r)
		return
	}
	if c.Deck != bridgeDeck && (c.Deck < 0 || c.Deck > len(rooftops)) {
		return
	}
	// The map can have changed since the save. Search from the exact spot
	// outwards on the same level, keeping the normal spawn only as a last resort.
	for ring := 0; ring <= 32; ring++ {
		for i := 0; i <= ring*6; i++ {
			s, co := math.Sincos(2 * math.Pi * float64(i) / float64(1+ring*6))
			distance := float64(ring) * .5
			q := point{c.X + s*distance, c.Z + co*distance}
			if w.canRestore(q, c.Deck) {
				p.X, p.Z, p.Deck = q.x, q.z, c.Deck
				return
			}
		}
	}
}

func (w *world) canRestore(q point, deck int) bool {
	if deck > 0 {
		return w.roofExitClear(q, nil, deck)
	}
	if deck == bridgeDeck && !bridgeClear(q, radius) {
		return false
	}
	// walkBounds includes the shop interior, sliding door panels and traffic.
	probe := player{Deck: deck}
	pos := w.walkBounds(&probe, q)
	if probe.Deck != deck || math.Hypot(pos.x-q.x, pos.z-q.z) > .00001 {
		return false
	}
	for _, peer := range w.Players {
		if peer.Deck == deck && math.Hypot(q.x-peer.X, q.z-peer.Z) < .51 {
			return false
		}
	}
	if deck == 0 {
		for _, prop := range w.Props {
			if math.Hypot(q.x-prop.X, q.z-prop.Z) < radius+.41 {
				return false
			}
		}
		for _, z := range w.Zombies {
			if z.alive() && math.Hypot(q.x-z.X, q.z-z.Z) < radius+z.tuning().Radius {
				return false
			}
		}
	}
	return true
}
