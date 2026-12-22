package main

import (
	_ "embed"
	"encoding/json"
	"math"
)

//go:embed web/line.json
var lineData []byte

const (
	railCars      = 4
	carPitch      = 9.0
	railFloor     = .38
	railDoor      = 2.87
	ticksPerMetre = 10
	dwellTicks    = 1200
	rampTicks     = 340
)

var line struct {
	Sites     []sitePlan
	Junctions []struct{ X, Z float64 }
	Track     [][3]float64
	Bridge    int
	Stops     []int
	Lots      [][4]float64
	Water     [][5]float64
	Platforms []struct {
		Height  float64
		Bounds  [4]float64
		Outline [][2]float64
	}
}

type railwayState struct {
	Cars     [railCars]shuttle
	Riders   map[int]*railRider `json:",omitempty"`
	Center   float64            // metres along the loop at the snapshot tick
	Station  int                // current stop while dwelling, destination while running
	Stopped  bool
	Until    int64
	Arrivals []int64
	start    int64
}

// Along is continuous through the whole consist: car i's centre is at -9*i.
// Seat zero means standing, never a reservation of the automatic cab.
type railRider struct {
	Car, Seat       int
	Side, Along     float64
	ground, heading float64
}

func (r *railRider) localZ() float64 { return r.Along + float64(r.Car)*carPitch }

func (r *railwayState) release(id int) {
	if rider := r.Riders[id]; rider != nil {
		if rider.Seat > 0 {
			r.Cars[rider.Car].vacate(rider.Seat)
		}
		delete(r.Riders, id)
	}
}

// The rolling stock rotates YXZ. Project the exact floor, including pitch on
// the bridge ramps, then interpolate between the two ends of a flexible joint.
func railFoot(c *shuttle, side, z float64) (point, float64) {
	s, k := math.Sincos(c.Steer)
	return c.at(side, z*k+railFloor*s), c.Alt + railFloor*k - z*s
}

func (r *railwayState) place(p *player, rider *railRider) {
	c := &r.Cars[rider.Car]
	z, half := rider.localZ(), c.spec().D/2
	if rider.Seat > 0 {
		c.place(p, rider.Seat)
	}
	end := clamp(z, -half, half)
	q, y := railFoot(c, rider.Side, end)
	if end != z {
		next := rider.Car - int(math.Copysign(1, z))
		other, height := railFoot(&r.Cars[next], rider.Side, -end)
		t := math.Abs(z-end) / (carPitch - 2*half)
		q.x += (other.x - q.x) * t
		q.z += (other.z - q.z) * t
		y += (height - y) * t
	}
	p.X, p.Z, rider.ground, rider.heading = q.x, q.z, y, c.Angle
}

func (r *railRider) moveTo(side, along float64) {
	// Taper the door lobbies into the aisle and the narrower gangways.
	r.Along = clamp(along, -(railCars-1)*carPitch-3.26, 3.26)
	r.Car = int(math.Floor(.5 - r.Along/carPitch))
	z := math.Abs(r.localZ())
	width := .365 + .56*clamp((z-2.39)/.42, 0, 1) - .696*clamp((z-3.1)/.61, 0, 1)
	r.Side = clamp(side, -width, width)
}

func (w *world) walkRail(p *player, rider *railRider) {
	if rider.Seat == 0 {
		c := &w.Rail.Cars[rider.Car]
		rotation := turn(c.Angle - rider.heading)
		p.facing, p.Angle = turn(p.facing+rotation), turn(p.Angle+rotation)
		dx, dz := p.direction()
		s, k := math.Sincos(c.Angle)
		vx, vz := (dx*k-dz*s)*1.94, (dx*s+dz*k)*1.94
		if p.Lock > .12 || p.HP == 0 || w.Tick < p.stunUntil {
			vx, vz = 0, 0
		} else if p.swing != nil {
			vx, vz = vx*.35, vz*.35
		} else if p.aim != nil {
			p.facing = *p.aim
		} else if vx != 0 || vz != 0 {
			p.facing = math.Atan2(dx, dz)
		}
		p.Angle = turn(p.Angle + turn(p.facing-p.Angle)*ease(16))
		p.vx += (vx - p.vx) * ease(22)
		p.vz += (vz - p.vz) * ease(22)
		x0, z0 := rider.Side, rider.Along
		rider.moveTo(x0+p.vx*dt, z0+p.vz*dt)
		p.motion.step = vec(rider.Side-x0, rider.Along-z0)
	}
	w.Rail.place(p, rider)
}

func (w *world) useRailSeat(p *player, stand bool, code int) string {
	r := w.Rail.Riders[p.ID]
	if r == nil || p.Lock > 0 {
		return ""
	}
	c := &w.Rail.Cars[r.Car]
	if stand {
		if r.Seat == 0 {
			return ""
		}
		c.vacate(r.Seat)
		r.Side, r.Seat = math.Copysign(.22, r.Side), 0
		w.sound("stand", p.X, p.Z)
	} else {
		seat := code - r.Car*len(c.Seats)
		if r.Seat > 0 || seat <= 0 || seat >= len(c.spec().Seats) {
			return ""
		}
		pos := c.spec().Seats[seat]
		if math.Hypot(r.Side-pos[0], r.localZ()-pos[1]) > 1.42 || math.Abs(r.localZ()) > 2.35 {
			return "请靠近座位"
		}
		if c.Seats[seat] != 0 {
			return "这个座位已有人"
		}
		c.Seats[seat], r.Seat = p.ID, seat
		r.Side, r.Along = pos[0], pos[1]-float64(r.Car)*carPitch
		w.sound("board", p.X, p.Z)
	}
	p.vx, p.vz, p.Walk, p.Lock = 0, 0, 0, .34
	w.Rail.place(p, r)
	return ""
}

func initRailway() {
	if err := json.Unmarshal(lineData, &line); err != nil {
		panic(err)
	}
	for _, lot := range line.Lots {
		walls = append(walls, box{lot[0], lot[1], 7.85, 6.15, lot[2]})
	}
	for _, b := range line.Water {
		walls = append(walls, box{b[0], b[1], b[2], b[3], b[4]})
	}
}

func railPoint(m float64) (x, z, y float64) {
	n := len(line.Track)
	i := int(math.Floor(m))
	f := m - float64(i)
	i = (i%n + n) % n
	a, b := line.Track[i], line.Track[(i+1)%n]
	return a[0] + (b[0]-a[0])*f, a[1] + (b[1]-a[1])*f, a[2] + (b[2]-a[2])*f
}

func legLength(i int) int {
	return (line.Stops[(i+1)%len(line.Stops)] - line.Stops[i] + len(line.Track)) % len(line.Track)
}
func travelTicks(i int) int64 { return int64(legLength(i)*ticksPerMetre + rampTicks) }

func (w *world) stepRailway() {
	r := &w.Rail
	count := len(line.Stops)
	if r.Arrivals == nil {
		r.Stopped = true
		r.Riders = make(map[int]*railRider)
		r.Until = w.Tick + dwellTicks
		r.Arrivals = make([]int64, count)
		for i := 1; i < count; i++ {
			r.Arrivals[i] = r.Arrivals[i-1] + dwellTicks + travelTicks(i-1)
		}
	}
	if w.Tick >= r.Until {
		r.start = w.Tick
		if r.Stopped {
			i := r.Station
			r.Until = w.Tick + travelTicks(i)
			r.Station = (i + 1) % count
			prev := (i + count - 1) % count
			r.Arrivals[i] = r.Arrivals[prev] + dwellTicks + travelTicks(prev)
		} else {
			r.Until = w.Tick + dwellTicks
			x, z, y := railPoint(float64(line.Stops[r.Station]) + float64(railCars-1)*carPitch/2 + 3.6)
			w.Sounds = append(w.Sounds, sound{Kind: "rail-horn", X: x, Z: z, Y: y + 2.7})
		}
		r.Stopped = !r.Stopped
	}
	center, speed := float64(line.Stops[r.Station]), 0.
	if !r.Stopped {
		// Integrate a trapezoidal speed profile; both ends have zero velocity.
		t, left := float64(w.Tick-r.start), float64(r.Until-w.Tick)
		const v = 1. / ticksPerMetre
		speed = v / dt * math.Min(1, math.Min(t, left)/rampTicks)
		if left < rampTicks {
			center -= v * left * left / (2 * rampTicks)
		} else {
			center -= float64(legLength((r.Station + count - 1) % count))
			if t < rampTicks {
				center += v * t * t / (2 * rampTicks)
			} else {
				center += v * (t - rampTicks*.5)
			}
		}
	}
	r.Center = center
	for i := range r.Cars {
		c := &r.Cars[i]
		c.index = -1 - i
		d := center + (float64(railCars-1)*.5-float64(i))*carPitch
		x, z, h := railPoint(d + 2.86)
		u, v, k := railPoint(d - 2.86)
		c.X, c.Z, c.Alt = (x+u)/2, (z+v)/2, (h+k)/2+.35
		c.Angle, c.Steer, c.Speed = math.Atan2(x-u, z-v), -math.Atan2(h-k, 5.72), speed
	}
}

var transferPosts = [2]point{{2.85, 4.99}, {-176.36, 0}}

func (w *world) railTransfer(p *player, index int) string {
	if p.Lock > 0 || w.Tick < p.jumpLandTick || p.Deck != 0 || w.car(p.ID) != nil || w.mount(p.ID) != nil {
		return ""
	}
	if index < 0 || index >= len(transferPosts) || math.Hypot(p.X-transferPosts[index].x, p.Z-transferPosts[index].z) > 1.63 {
		return "请靠近接驳站牌"
	}
	for _, ahead := range []float64{0, .72, -.72, 1.44, -1.44, 2.16, -2.16, 2.88, -2.88} {
		q := point{-179.94, ahead}
		yaw := -math.Pi / 2
		if index == 1 {
			q = point{1.91, 4.99 + ahead}
			yaw = math.Pi
		}
		if w.landing(q, p) {
			p.motion = unitMotion{}
			p.X, p.Z, p.facing, p.Angle = q.x, q.z, yaw, yaw
			p.vx, p.vz, p.Walk, p.Lock = 0, 0, 0, .48
			w.sound("rail-chime", q.x, q.z)
			return ""
		}
	}
	return "接驳点拥挤，请稍等"
}

func (w *world) useRailway(p *player, index int) string {
	if p.Lock > 0 || w.Tick < p.jumpLandTick || p.Deck != 0 || w.mount(p.ID) != nil {
		return ""
	}
	if !w.Rail.Stopped || w.Rail.Until-w.Tick < 55 || w.Tick-w.Rail.start < 45 {
		return "请等列车停稳开门"
	}
	if c := w.car(p.ID); c != nil {
		if c.index >= 0 {
			return "请先下车"
		}
		r := w.Rail.Riders[p.ID]
		if r == nil || r.Car != index || r.Seat != 0 || math.Abs(math.Abs(r.localZ())-railDoor) > .65 || r.Side > .34 {
			return "请到站台侧车门下车"
		}
		// All platforms are on the city side of the loop (local -X).
		for _, side := range []float64{-2.32, -3.05, -3.8} {
			for _, offset := range []float64{0, -.57, .57} {
				q := c.at(side, math.Copysign(railDoor, r.localZ())+offset)
				if !w.landing(q, p) {
					continue
				}
				w.Rail.release(p.ID)
				p.motion = unitMotion{}
				p.Walk, p.vx, p.vz = 0, 0, 0
				p.X, p.Z, p.Lock = q.x, q.z, .42
				p.facing, p.Angle = turn(c.Angle-math.Pi/2), turn(c.Angle-math.Pi/2)
				w.sound("stand", p.X, p.Z)
				return ""
			}
		}
		return "站台拥挤，请稍后再试"
	}
	if index < 0 || index >= railCars {
		return ""
	}
	c := &w.Rail.Cars[index]
	dx, dz := p.X-c.X, p.Z-c.Z
	sn, cs := math.Sincos(c.Angle)
	side, ahead := dx*cs-dz*sn, dx*sn+dz*cs
	if side > -1.2 || side < -5.85 || math.Abs(ahead) > 4.7 {
		return "请从站台一侧上车"
	}
	// Board into the nearer vestibule. A full bench does not block boarding.
	r := &railRider{Car: index, Side: -.18, Along: math.Copysign(railDoor, ahead) - float64(index)*carPitch}
	w.Rail.Riders[p.ID] = r
	p.motion = unitMotion{}
	p.facing = c.Angle
	if ahead >= 0 {
		p.facing = turn(c.Angle + math.Pi)
	}
	p.Angle = p.facing
	w.Rail.place(p, r)
	p.resetPosture()
	p.Walk, p.Reach, p.vx, p.vz, p.Lock = 0, 0, 0, 0, .4
	w.sound("board", p.X, p.Z)
	return ""
}
