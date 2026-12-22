package main

import (
	_ "embed"
	"encoding/json"
	"math"
	"math/rand"
)

// The server and the bundled scene use the same layout, in world metres.
//
//go:embed web/district.json
var districtData []byte

type vehicleSpec struct {
	Name, Model              string
	X, Z, W, D, Speed, Rotor float64
	SeatLift                 float64
	Seats                    [][2]float64
}

type weaponSpec struct {
	ID, Name, Kind, Description string
	Reach, Arc, Push, Speed     float64
	Damage                      int
	Windup, Active, Cooldown    int64 // 100 Hz simulation ticks
}

var district struct {
	Railway                 struct{ Car vehicleSpec }
	Fleet                   []vehicleSpec
	Facilities              map[string][3]float64
	DeliveryBays            [][3]float64 // x,z,clearance radius
	Weapons                 []weaponSpec
	WeaponsPerKind          int
	WeaponZones             [][][2]float64
	Blocks                  [][6]float64
	Groves, Pucks, Helipads [][2]float64
	Half                    float64
	Roads                   [4]float64
	Places, Targets         map[string][4]float64
	Fixtures                [][4]float64
	Trees                   [][3]float64
	Lanterns, Gate          [][2]float64
	Landmarks               []struct {
		X, Z, Scale float64
		Kind, Name  string
	}
	LandmarkFootprints map[string][2]float64
}

func init() {
	if err := json.Unmarshal(districtData, &district); err != nil {
		panic(err)
	}
	for _, pad := range district.Helipads {
		for _, a := range district.Blocks {
			if a[0] == pad[0] && a[1] == pad[1] {
				rooftops = append(rooftops, roofDeck{a[0], a[1], a[2], a[3], a[4] + .125})
				break
			}
		}
	}
	add := func(a [4]float64) { walls = append(walls, box{a[0], a[1], a[2], a[3], 0}) }
	for _, a := range district.Places {
		add(a)
	}
	for _, a := range district.Fixtures {
		add(a)
	}
	for _, a := range district.Trees {
		poles = append(poles, post{a[0], a[1], a[2] * .57})
	}
	for _, a := range district.Lanterns {
		poles = append(poles, post{a[0], a[1], .15})
	}
	for _, a := range district.Gate {
		poles = append(poles, post{a[0], a[1], .22})
	}
	for id, a := range district.Targets {
		objects[id] = target{a[0], a[1], a[2]}
		if cityEvents[id] > 0 {
			add([4]float64{a[0], a[1], .72, .55})
			duration[id] = cityEvents[id]
		}
	}
	for _, a := range district.Blocks {
		// Landmark entries have their own visible bases in city.js. The raw
		// block is a layout envelope and used to create an invisible wall
		// around the smaller rendered structure.
		if a[5] == 7 {
			continue
		}
		add([4]float64{a[0], a[1], a[2], a[3]})
	}
	for _, landmark := range district.Landmarks {
		footprint := district.LandmarkFootprints[landmark.Kind]
		if footprint[0] > 0 && footprint[1] > 0 {
			add([4]float64{landmark.X, landmark.Z, footprint[0] * landmark.Scale, footprint[1] * landmark.Scale})
		}
	}
	for _, a := range district.Groves {
		poles = append(poles, post{a[0], a[1], .34})
	}
	initRailway()
	initSites()
	initZombieSafeZones()
}

var cityEvents = map[string]int64{"train": 900, "wheel": 1600, "cinema": 1200, "beacon": 1400, "pins": 150, "fountain": 900}

// Snapshots carry the start tick, not a stream of particle/animation transforms.
type streetEvent struct {
	Start int64
	ID    int
	Pick  int
	Aim   float64
	X, Z  float64 `json:",omitempty"`
}

var duration = map[string]int64{"claw": 255, "capsule": 170, "hoop": 211, "ramen": 180, "wish": 330, "feed": 480, "record": 660, "fireworks": 560}

func (w *world) playStreet(p *player, m command) string {
	id := m.Target
	if p.Lock > 0 {
		return ""
	}
	if w.mount(p.ID) != nil || w.car(p.ID) != nil {
		return "请先下车"
	}
	t, ok := w.locate(p, id, nil)
	if !ok {
		return "再靠近一点"
	}
	if _, busy := w.Street[id]; busy {
		return "稍等一下"
	}
	if w.Street == nil {
		w.Street = make(map[string]streetEvent)
	}
	ev := streetEvent{Start: w.Tick, ID: p.ID, Pick: rand.Intn(6)}
	if id == "pins" && !w.resetPins() {
		return "请先清空练习场的球桶位置"
	}
	if id == "claw" || id == "hoop" {
		// Allow for a bounded round trip, never accept a client-supplied score.
		tick := m.Tick
		if tick < w.Tick-26 || tick > w.Tick {
			tick = w.Tick
		}
		ev.Aim = math.Sin(float64(tick%240) * math.Pi / 120)
		ev.Pick = 0
		if math.Abs(ev.Aim) <= .32 {
			ev.Pick = 1
		}
		if id == "hoop" {
			p.Baskets += ev.Pick
			ev.X, ev.Z = p.X, p.Z
			t.x, t.z = -8.25, 13.05
		} else {
			p.Prizes += ev.Pick
		}
	}
	if id == "capsule" {
		p.Toys |= 1 << ev.Pick
	}
	if id == "ramen" {
		p.Meal = w.Tick + 3000
	}
	w.Street[id] = ev
	w.sound(id, t.x, t.z)
	p.facing = math.Atan2(t.x-p.X, t.z-p.Z)
	p.Lock, p.Reach = .32, .49
	return ""
}

func (w *world) stepStreet() {
	for id, e := range w.Street {
		age := w.Tick - e.Start
		if age >= duration[id] {
			delete(w.Street, id)
			continue
		}
		t := objects[id]
		switch id {
		case "hoop", "claw":
			if id == "hoop" && age == 95 || id == "claw" && age == 168 {
				if e.Pick == 1 {
					w.sound("win", t.x, t.z)
				} else {
					w.sound("miss", t.x, t.z)
				}
			}
		case "fireworks":
			if age == 88 || age == 218 || age == 348 {
				w.sound("boom", t.x, t.z)
			}
		case "record":
			if age%40 == 0 {
				w.sound("note"+string(rune('0'+(int(age/40)+e.Pick)%8)), t.x, t.z)
			}
		}
	}
}
