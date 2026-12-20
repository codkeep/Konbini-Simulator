package main

import "math"

// Local +Z points forward. Seats are front row first, then the rear row.
type shuttle struct {
	X, Z, Angle, Speed, Steer, Spin float64
	Seats                           [4]int
}

func (w *world) mount(id int) *bicycle {
	for i := range w.Bikes {
		if w.Bikes[i].Owner == id {
			return &w.Bikes[i]
		}
	}
	return nil
}
func (c *shuttle) seat(id int) int {
	for i, owner := range c.Seats {
		if owner == id {
			return i
		}
	}
	return -1
}
func (c *shuttle) vacate(i int) {
	c.Seats[i] = 0
	if i == 0 {
		c.Speed, c.Steer = 0, 0
	}
}
func (c *shuttle) at(side, ahead float64) point {
	s, k := math.Sincos(c.Angle)
	return point{c.X + k*side + s*ahead, c.Z - s*side + k*ahead}
}
func (c *shuttle) nearest(p *player) point {
	s, k := math.Sincos(c.Angle)
	dx, dz := p.X-c.X, p.Z-c.Z
	return c.at(clamp(dx*k-dz*s, -.69, .69), clamp(dx*s+dz*k, -1.23, 1.23))
}
func (c *shuttle) place(p *player, i int) {
	q := c.at([2]float64{-.352, .352}[i%2], [2]float64{.295, -.632}[i/2])
	p.X, p.Z, p.Angle, p.facing = q.x, q.z, c.Angle, c.Angle
}
func (w *world) vehicleContact(q *point, r float64, ignore *bicycle, skipCart bool) bool {
	hit := false
	for i := range w.Bikes {
		b := &w.Bikes[i]
		if b != ignore && b.push(q, r) {
			hit = true
		}
	}
	c := &w.Cart
	if !skipCart {
		body := box{c.X, c.Z, 1.47, 2.54, c.Angle}
		hit = body.push(q, r) || hit
	}
	return hit
}
func (w *world) landing(q point, rider *player) bool {
	if !clearStreet(q, radius+.015) || w.vehicleContact(&q, radius+.015, nil, false) {
		return false
	}
	for _, peer := range w.Players {
		if peer != rider && math.Hypot(peer.X-q.x, peer.Z-q.z) < .51 {
			return false
		}
	}
	return true
}
func (w *world) exitCart(p *player, i int) bool {
	side := [2]float64{-1, 1}[i%2]
	row := [2]float64{.36, -.58}[i/2]
	for _, x := range []float64{side * 1.1, -side * 1.1, side * 1.41, -side * 1.41, 0, .57, -.57} {
		for _, z := range []float64{row, row + .55, row - .55, 0, -1, 1, -1.67, 1.67} {
			q := w.Cart.at(x, z)
			if w.landing(q, p) {
				p.X, p.Z = q.x, q.z
				return true
			}
		}
	}
	return false
}
func (w *world) board(p *player, horn bool) string {
	c := &w.Cart
	i := c.seat(p.ID)
	if horn {
		if i != 0 {
			return "只有驾驶员能鸣笛"
		}
		if w.Tick >= p.bellAfter {
			w.sound("horn", c.X, c.Z)
			p.bellAfter = w.Tick + 58
		}
		return ""
	}
	if i >= 0 {
		if i > 0 && math.Abs(c.Speed) > .08 {
			return "请等车停稳再下车"
		}
		if i == 0 {
			if math.Abs(c.Speed) > .85 {
				w.sound("stop", c.X, c.Z)
			}
			c.Speed = 0
		}
		if !w.exitCart(p, i) {
			return "这里没有落脚的空地"
		}
		c.vacate(i)
		w.sound("stand", p.X, p.Z)
	} else {
		if math.Abs(c.Speed) > .08 {
			return "请等车停稳再上车"
		}
		i = c.seat(0)
		if i < 0 {
			return "观光车已满座"
		}
		c.Seats[i] = p.ID
		c.place(p, i)
		w.sound("board", p.X, p.Z)
	}
	p.Walk, p.Reach, p.vx, p.vz, p.Lock = 0, 0, 0, 0, .35
	return ""
}

// The four streets wrap around the raised shop island.
func (w *world) cartClear(c shuttle) bool {
	road := district.Roads
	for _, side := range [...]float64{-.365, .365} {
		for _, z := range [...]float64{-.91, -.303, .303, .91} {
			q := c.at(side, z)
			outer := q.x < road[0]+.4 || q.x > road[1]-.4 || q.z < road[2]+.4 || q.z > road[3]-.4
			inner := q.x > -7.37 && q.x < 4.49 && q.z > -5.84 && q.z < 3.42
			if outer || inner || !clearStreet(q, .413) || w.vehicleContact(&q, .413, nil, true) {
				return false
			}
		}
	}
	return true
}
func (w *world) drive(p *player) {
	c := &w.Cart
	xAxis, yAxis := p.axes()
	throttle := -yAxis
	target, acc := throttle*1.65, 3.8
	if throttle > 0 {
		target = throttle * 4.35
	}
	if c.Speed*target < 0 {
		acc = 8
	}
	if p.keys&brake != 0 || p.Lock > .18 {
		target, acc = 0, 14
	}
	c.Speed += clamp(target-c.Speed, -acc*dt, acc*dt)
	c.Steer += (-xAxis - c.Steer) * ease(10)
	if math.Abs(c.Steer) < .001 {
		c.Steer = 0
	}
	da := c.Steer * (1.34 + .13*math.Abs(c.Speed)) * dt
	if c.Speed < -.05 {
		da = -da
	}
	next := *c
	next.Angle = turn(c.Angle + da)
	if da != 0 && w.cartClear(next) {
		c.Angle = next.Angle
	}
	ds := c.Speed * dt
	if ds == 0 {
		return
	}
	q := c.at(0, ds)
	next = *c
	next.X, next.Z = q.x, q.z
	if w.cartClear(next) {
		c.X, c.Z = q.x, q.z
		c.Spin += ds / .247
	} else {
		if math.Abs(c.Speed) > 1.1 {
			w.sound("stop", c.X, c.Z)
		}
		c.Speed = 0
	}
}
