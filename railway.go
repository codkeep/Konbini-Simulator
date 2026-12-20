package main

import (
	_ "embed"
	"encoding/json"
	"math"
)

//go:embed web/line.json
var lineData []byte

const (
	railCars   = 6
	carPitch   = 9.0
	dwellTicks = 1200
	rampTicks  = 340
)

var line struct {
	Track [][3]float64
	Stops []int
	Lots  [][4]float64
}

type railwayState struct {
	Cars     [railCars]shuttle
	Station  int // current stop while dwelling, destination while running
	Stopped  bool
	Until    int64
	Arrivals []int64
	start    int64
}

func initRailway() {
	if err := json.Unmarshal(lineData, &line); err != nil {
		panic(err)
	}
	for _, lot := range line.Lots {
		walls = append(walls, box{lot[0], lot[1], 7.85, 6.15, lot[2]})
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
func travelTicks(i int) int64 { return int64(legLength(i)*6 + rampTicks) }

func (w *world) stepRailway() {
	r := &w.Rail
	count := len(line.Stops)
	if r.Arrivals == nil {
		r.Stopped = true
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
		}
		r.Stopped = !r.Stopped
	}
	center, speed := float64(line.Stops[r.Station]), 0.
	if !r.Stopped {
		// Integrate a trapezoidal speed profile; both ends have zero velocity.
		t, left := float64(w.Tick-r.start), float64(r.Until-w.Tick)
		const v = 1. / 6 // metres per tick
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

func (w *world) railTransfer(p *player, index int) string {
	if p.Lock > 0 || w.Tick < p.jumpLandTick || p.Deck != 0 || w.car(p.ID) != nil || w.mount(p.ID) != nil {
		return ""
	}
	posts := [2]point{{2.85, 4.99}, {-176.36, 0}}
	if index < 0 || index >= len(posts) || math.Hypot(p.X-posts[index].x, p.Z-posts[index].z) > 1.63 {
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
		seat := c.seat(p.ID)
		// All platforms are on the city side of the loop (local -X).
		for _, side := range []float64{-2.32, -3.05, -3.8} {
			for _, z := range []float64{2.93, -2.93, 1.5, -1.5, 0} {
				q := c.at(side, z)
				if !w.landing(q, p) {
					continue
				}
				c.vacate(seat)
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
	// Slot zero is the automatic cab, never a player-controlled driver's seat.
	for i := 1; i < len(c.spec().Seats); i++ {
		if c.Seats[i] != 0 {
			continue
		}
		c.Seats[i] = p.ID
		c.place(p, i)
		p.resetPosture()
		p.Walk, p.Reach, p.vx, p.vz, p.Lock = 0, 0, 0, 0, .45
		w.sound("board", p.X, p.Z)
		return ""
	}
	return "这节已满，请换一节车厢"
}
