package main

import (
	"math"
	"sort"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"
)

type player struct {
	ID                                     int
	account                                string
	Name                                   string
	Score, Rank                            int
	saveDirty                              bool
	Inventory                              *playerInventory `json:"-"`
	activeVehicle                          string
	X, Z, Angle, Walk, Stride, Reach, Lock float64
	Crouching                              bool    `json:",omitempty"`
	JumpY                                  float64 `json:",omitempty"`
	JumpEnd                                int64   `json:",omitempty"`
	Can, Basket, Paid                      bool
	Deck                                   int    `json:",omitempty"`
	Chat                                   string `json:",omitempty"`
	Until                                  int64  `json:",omitempty"`
	Prizes                                 int    `json:",omitempty"`
	Baskets                                int    `json:",omitempty"`
	Toys                                   int    `json:",omitempty"`
	Meal                                   int64  `json:",omitempty"`
	Weapon                                 string `json:",omitempty"`
	HP                                     int
	SafeZone                               bool  `json:",omitempty"`
	Attack, Hit                            int64 `json:",omitempty"`
	DownUntil, GuardUntil                  int64 `json:",omitempty"`
	keys                                   int
	stick                                  *stickInput
	aim                                    *float64
	facing, yaw, vx, vz                    float64
	lastInput, chatAfter, bellAfter        int64
	jumpLandTick                           int64
	attackAfter, stunUntil, healAt         int64
	swing                                  *weaponSpec
	struck                                 bool
	motion                                 unitMotion
}
type sound struct {
	Kind            string
	Shot            int     `json:",omitempty"`
	Shooter         int     `json:",omitempty"`
	Focus           float64 `json:",omitempty"`
	Voice           string  `json:",omitempty"`
	X, Z            float64
	Y, Angle, Pitch float64 `json:",omitempty"`
}
type chatMessage struct {
	ID   int64
	Name string
	Text string
	Time int64
}
type groundWeapon struct {
	ID    string
	spec  *weaponSpec
	X, Z  float64
	Deck  int `json:",omitempty"`
	Owner int `json:",omitempty"`
}
type world struct {
	zombieState
	Tick                   int64
	Players                []*player
	Podium                 []*standing `json:",omitempty"`
	standings              *standings
	ChatHistory            []chatMessage `json:",omitempty"`
	nextChatID             int64
	Bikes                  []bicycle
	Cart                   shuttle
	Rail                   railwayState
	Fleet                  []*shuttle
	Props                  []prop
	Weapons                []groundWeapon
	weaponsDirty           bool
	Shots                  []projectile `json:",omitempty"`
	windups                []projectile
	nextShot               int
	physics                *simulation
	Umbrella               int
	Open, Ready, Threshold bool
	Door, Vend, Till       float64
	Sounds                 []sound                `json:",omitempty"`
	Street                 map[string]streetEvent `json:",omitempty"`
	nextID                 int
}

const inputMask = forward | back | left | right | brake | ascend | descend | sprint | crouch

type command struct {
	Type, Name, Text, Target         string
	Action, Item, Username, Password string
	Resume                           string
	Register                         bool
	Keys, Vehicle                    int
	Yaw                              float64
	Aim                              *float64    `json:",omitempty"`
	Pitch                            *float64    `json:",omitempty"`
	Sight                            *sightRay   `json:",omitempty"`
	FirstPerson                      bool        `json:",omitempty"`
	Stick                            *stickInput `json:",omitempty"`
	Tick                             int64
}

// Screen-relative axes, positive right and down. Never trust client magnitude.
type stickInput struct{ X, Y float64 }

func (p *player) axes() (float64, float64) {
	if p.stick != nil {
		return p.stick.X, p.stick.Y
	}
	return axis(p.keys, right, left), axis(p.keys, back, forward)
}

func fresh() *world {
	w := &world{Bikes: []bicycle{
		{X: 1.225, Z: 1.39, Angle: -.94, Phase: .43},
		{X: -6.03, Z: 4.83, Angle: .35, Phase: 1.7},
		{X: -4.84, Z: 4.83, Angle: .35, Phase: 2.3},
		{X: -3.65, Z: 4.83, Angle: .35, Phase: -.6},
	}}
	for i, s := range district.Fleet {
		if i > 0 {
			w.Fleet = append(w.Fleet, &shuttle{})
		}
		*w.at(i) = shuttle{X: s.X, Z: s.Z, index: i}
	}
	w.stepRailway()
	w.initPhysics()
	w.scatterWeapons()
	w.initZombies()
	return w
}
func (w *world) sound(k string, x, z float64) {
	w.Sounds = append(w.Sounds, sound{Kind: k, X: x, Z: z})
}
func (w *world) playerByID(id int) *player {
	for _, p := range w.Players {
		if p.ID == id {
			return p
		}
	}
	return nil
}

// Preserve simulation order. Earlier arrivals win ties, including at zero.
func (w *world) rankPlayers() {
	order := append([]*player(nil), w.Players...)
	sort.SliceStable(order, func(i, j int) bool { return order[i].Score > order[j].Score })
	for i, p := range order {
		p.Rank = i + 1
	}
}

func (w *world) awardKill(owner int) {
	if p := w.playerByID(owner); p != nil {
		p.Score++
		if w.standings != nil {
			p.Inventory.Score = p.Score
			p.saveDirty = true
			w.rankAccount(p)
			return
		}
		w.rankPlayers()
	}
}

func clean(s string, n int) string {
	s = strings.Join(strings.Fields(s), " ")
	if utf8.RuneCountInString(s) > n {
		return ""
	}
	visible := false
	for _, r := range s {
		if !unicode.IsPrint(r) || r == '\u2800' || r == '\u3164' || r == '\uffa0' || r == '\u115f' || r == '\u1160' {
			return ""
		}
		if !unicode.IsMark(r) && r != ' ' {
			visible = true
		}
	}
	if !visible {
		return ""
	}
	return s
}
func (w *world) join(name string) (*player, string) {
	return w.joinWithProfile(name, "", newInventory())
}

func (w *world) checkName(name string) string {
	if name == "" {
		return "请输入 1 至 12 个可见字符"
	}
	for _, p := range w.Players {
		if strings.EqualFold(p.Name, name) {
			return "这个昵称有人用了，换一个吧"
		}
	}
	return ""
}

func (w *world) joinWithProfile(name string, account string, profile *playerInventory) (*player, string) {
	name = clean(name, 12)
	if notice := w.checkName(name); notice != "" {
		return nil, notice
	}
	w.nextID++
	p := &player{ID: w.nextID, Name: name, Angle: .35, facing: .35, HP: maxHP, account: account, Inventory: profile}
	p.Prizes, p.Baskets, p.Toys = profile.Prizes, profile.Baskets, profile.Toys
	if hasItem(profile.Weapons, profile.ActiveWeapon) {
		p.Weapon = profile.ActiveWeapon
	}
	w.spawnPlayer(p)
	w.restore(p, profile.Checkpoint)
	w.Players = append(w.Players, p)
	p.Score = profile.Score
	if w.standings != nil {
		w.rankAccount(p)
	} else {
		w.rankPlayers()
	}
	return p, ""
}

func (w *world) spawnPlayer(p *player) {
	p.Deck, p.Angle, p.facing = 0, .35, .35
	// Fill the centre of the crossing first, keeping the parked bike clear.
	spawned := false
	for i := 0; i < 28; i++ {
		x := doorX + [7]float64{0, 1.44, -1.44, 2.88, -2.88, 4.32, -4.32}[i%7]
		z := 4.18 + [4]float64{0, 1.03, 2.06, -.93}[i/7]
		q := point{x, z}
		taken := !clearStreet(q, radius+.05) || w.vehicleContact(&q, radius+.05, nil, false)
		for _, peer := range w.Players {
			if peer != p && peer.Deck == 0 && math.Hypot(peer.X-x, peer.Z-z) < .85 {
				taken = true
				break
			}
		}
		if !taken {
			p.X, p.Z = x, z
			spawned = true
			break
		}
	}
	// There is no room cap. Once the centre is busy, spread new arrivals over
	// the surrounding streets instead of stacking them at the zero position.
	if !spawned {
		for ring := 1; ring < 40 && !spawned; ring++ {
			count := ring * 8
			for i := 0; i < count; i++ {
				a := float64(i) * 2 * math.Pi / float64(count)
				x := clamp(math.Sin(a)*float64(ring)*1.18, -district.Half+1, district.Half-1)
				z := clamp(math.Cos(a)*float64(ring)*1.18, -district.Half+1, district.Half-1)
				q := point{x, z}
				if !clearStreet(q, radius+.05) || w.vehicleContact(&q, radius+.05, nil, false) {
					continue
				}
				for _, peer := range w.Players {
					if peer != p && peer.Deck == 0 && math.Hypot(peer.X-x, peer.Z-z) < .85 {
						q.x = math.Inf(1)
						break
					}
				}
				if math.IsInf(q.x, 1) {
					continue
				}
				p.X, p.Z, spawned = x, z, true
				break
			}
		}
	}
}

func (w *world) leave(p *player) {
	for i, q := range w.Players {
		if p == q {
			w.Players = append(w.Players[:i], w.Players[i+1:]...)
			if w.standings == nil {
				w.rankPlayers()
			}
			break
		}
	}
	if b := w.mount(p.ID); b != nil {
		b.release()
	}
	if w.Rail.Riders[p.ID] != nil {
		w.Rail.release(p.ID)
	} else if c := w.car(p.ID); c != nil {
		i := c.seat(p.ID)
		c.vacate(i)
		if i == 0 && c.airborne() {
			for j, id := range c.Seats {
				if id != 0 {
					c.Seats[0], c.Seats[j] = id, 0
					break
				}
			}
		}
	}
	w.recall(p)
	w.physics.remove(p)
	w.releaseWeapon(p)
	if w.Umbrella == p.ID {
		w.Umbrella = 0
	}
	w.Threshold = w.inDoor()
}
func (w *world) inDoor() bool {
	for _, q := range w.Players {
		if q.Deck == 0 && w.car(q.ID) == nil && math.Abs(q.X-doorX) < 1.142 && math.Abs(q.Z-doorZ) < .348 {
			return true
		}
	}
	return false
}
func (w *world) step() {
	w.Tick++
	w.stepRailway()
	w.stepStreet()
	if !w.Open && w.Door > 0 && w.inDoor() {
		w.Open = true
		w.sound("jam", doorX, doorZ)
	}
	inc := dt * 1.856
	if !w.Open {
		inc = -inc
	}
	prev := w.Door
	w.Door = clamp(w.Door+inc, 0, 1)
	if prev != w.Door && (w.Door == 0 || w.Door == 1) {
		w.sound("latch", doorX, doorZ)
	}
	w.Till = math.Max(0, w.Till-dt)
	for i := range w.Bikes {
		b := &w.Bikes[i]
		b.Bell = math.Max(0, b.Bell-dt)
	}
	if w.Vend > 0 {
		w.Vend = math.Max(0, w.Vend-dt)
		w.Ready = w.Vend == 0
	}
	for _, p := range w.Players {
		if w.Tick-p.lastInput > 65 {
			p.keys = 0
			p.stick = nil
			p.aim = nil
		}
		if p.Until != 0 && w.Tick >= p.Until {
			p.Chat = ""
			p.Until = 0
		}
		p.Lock = math.Max(0, p.Lock-dt)
		p.Reach = math.Max(0, p.Reach-dt)
		if p.HP == 0 {
			continue
		}
		if b := w.mount(p.ID); b != nil {
			p.resetPosture()
			w.ride(p, b)
		} else if w.car(p.ID) == nil {
			w.walk(p)
		} else {
			p.resetPosture()
		}
	}
	w.simulate()
	// Place every passenger after the vehicle update, irrespective of join order.
	for _, p := range w.Players {
		if rider := w.Rail.Riders[p.ID]; rider != nil {
			w.walkRail(p, rider)
		} else if c := w.car(p.ID); c != nil {
			c.place(p, c.seat(p.ID))
		}
	}
	w.hitZombiesWithVehicles()
	w.moveZombies()
	w.resolveUnitContacts()
	w.stepCombat()
	w.attackZombies()
	for _, p := range w.Players {
		p.SafeZone = w.zombieSafe(p)
		if p.HP == 0 {
			p.resetPosture()
		}
	}
	w.returnAbandonedVehicles()
	w.Threshold = w.inDoor()
}

// hitZombiesWithVehicles applies impact damage only to driven ground vehicles
// and ridden bicycles. The enlarged footprint catches fast crossings without
// making parked, airborne, or autonomous vehicles harmful.
func (w *world) hitZombiesWithVehicles() {
	for i := 0; i <= len(w.Fleet); i++ {
		c := w.at(i)
		if c == nil || c.spec().Rotor > 0 || c.Deck != 0 || c.airborne() || c.Seats[0] == 0 {
			continue
		}
		driver := w.playerByID(c.Seats[0])
		if driver == nil || driver.HP <= 0 {
			continue
		}
		w.hitZombiesInVehicleFootprint(driver.ID, c.X, c.Z, c.Angle, c.spec().W, c.spec().D, c.Speed)
	}
	for i := range w.Bikes {
		b := &w.Bikes[i]
		if b.Owner == 0 || b.Deck != 0 {
			continue
		}
		rider := w.playerByID(b.Owner)
		if rider == nil || rider.HP <= 0 {
			continue
		}
		w.hitZombiesInVehicleFootprint(rider.ID, b.X, b.Z, b.Angle, .39, 1.85, b.Speed)
	}
}

func (w *world) hitZombiesInVehicleFootprint(owner int, x, centerZ, angle, width, depth, speed float64) {
	if math.Abs(speed) < zombieVehicleHitSpeed {
		return
	}
	sinAngle, cosAngle := math.Sincos(angle)
	// Include one simulation step of travel so a fast vehicle cannot pass
	// through a zombie between two 100 Hz snapshots.
	aheadPadding := math.Abs(speed)*dt + .08
	travelDir := angle
	if speed < 0 {
		travelDir = turn(angle + math.Pi)
	}
	for _, enemy := range w.Zombies {
		if enemy == nil || !enemy.alive() || enemy.vehicleHitAt > 0 && w.Tick-enemy.vehicleHitAt < zombieVehicleHitCooldown {
			continue
		}
		dx, dz := enemy.X-x, enemy.Z-centerZ
		side := dx*cosAngle - dz*sinAngle
		ahead := dx*sinAngle + dz*cosAngle
		radius := enemy.tuning().Radius + .06
		if math.Abs(side) > width/2+radius || math.Abs(ahead) > depth/2+radius+aheadPadding {
			continue
		}
		w.hitZombieByVehicle(enemy, travelDir, math.Abs(speed), owner)
	}
}
func (w *world) apply(p *player, m command) string {
	switch m.Type {
	case "input":
		if p.HP == 0 {
			return ""
		}
		if m.Keys&^inputMask != 0 || math.Abs(m.Yaw) > 1e5 {
			return ""
		}
		if m.Keys&brake != 0 && p.keys&brake == 0 {
			b := w.mount(p.ID)
			c := w.car(p.ID)
			if b != nil && math.Abs(b.Speed) > .85 || c != nil && c.Seats[0] == p.ID && math.Abs(c.Speed) > .85 {
				w.sound("stop", p.X, p.Z)
			}
		}
		if m.Stick != nil && (math.Abs(m.Stick.X) > 1 || math.Abs(m.Stick.Y) > 1) {
			return ""
		}
		p.keys, p.stick = m.Keys, m.Stick
		p.aim = nil
		if m.Aim != nil && math.Abs(*m.Aim) <= math.Pi {
			if weapon := w.ownedWeapon(p); weapon != nil && weapon.spec.Speed > 0 {
				p.aim = m.Aim
			}
		}
		p.yaw = m.Yaw
		p.lastInput = w.Tick
	case "jump":
		w.jump(p)
	case "chat":
		text := clean(m.Text, 32)
		if text == "" {
			return "message must contain 1-32 visible characters"
		}
		if w.Tick < p.chatAfter {
			return "发得太快了，请稍等"
		}
		p.Chat = text
		p.Until = w.Tick + 650
		p.chatAfter = w.Tick + 55
		w.nextChatID++
		w.ChatHistory = append(w.ChatHistory, chatMessage{ID: w.nextChatID, Name: p.Name, Text: text, Time: time.Now().UnixMilli()})
		if len(w.ChatHistory) > 5 {
			w.ChatHistory = w.ChatHistory[len(w.ChatHistory)-5:]
		}
	case "attack":
		return w.attackCommand(p, m)
	case "drop":
		return w.dropWeapon(p)
	case "economy":
		return w.economyCommand(p, m)
	case "use":
		if p.HP == 0 || w.Tick < p.stunUntil || p.swing != nil {
			return ""
		}
		if _, ok := district.Facilities[m.Target]; ok {
			return w.useFacility(p, m.Target)
		}
		if _, ok := district.Targets[m.Target]; ok {
			if p.Deck != 0 || w.car(p.ID) != nil {
				return "请到街道上再互动"
			}
			return w.playStreet(p, m)
		}
		return w.useVehicle(p, m.Target, m.Vehicle)
	}
	return ""
}

type target struct{ x, z, r float64 }

var objects = map[string]target{"door": {doorX, doorZ, 1.52}, "umbrella": {-2.79, .98, 1.08}, "machine": {-5.07, 1.33, 1.2}, "bin": {-3.886, 1.021, .939}, "till": {-1.453, -2.711, 1.161}}

func (w *world) locate(p *player, id string, b *bicycle) (target, bool) {
	t, ok := objects[id]
	if id != "door" && p.inside() != (id == "rack" || id == "till") {
		return t, false
	}
	switch id {
	case "rack":
		best := math.Inf(1)
		for _, b := range shelves {
			dx, dz := math.Max(0, b.w/2-.065), math.Max(0, b.d/2-.065)
			if b.w > b.d {
				dz = 0
			} else {
				dx = 0
			}
			x, z := b.x+clamp(p.X-b.x, -dx, dx), b.z+clamp(p.Z-b.z, -dz, dz)
			if d := math.Hypot(x-p.X, z-p.Z); d < best {
				best = d
				t = target{x, z, .983}
				ok = true
			}
		}
	case "bike", "bell":
		t = target{b.X, b.Z, 1.45}
		ok = true
	}
	return t, ok && math.Hypot(p.X-t.x, p.Z-t.z) <= t.r+.12
}
func (w *world) use(p *player, id string) string {
	return w.useVehicle(p, id, 0)
}
func (w *world) useVehicle(p *player, id string, index int) string {
	if id == "railLink" {
		return w.railTransfer(p, index)
	}
	if id == "rail" {
		return w.useRailway(p, index)
	}
	if id == "railSit" || id == "railStand" {
		return w.useRailSeat(p, id == "railStand", index)
	}
	if (id == "bike" || id == "cart") && w.Tick < p.jumpLandTick {
		return ""
	}
	if id == "weapon" {
		return w.takeWeapon(p, index)
	}
	if (id == "bike" || id == "bell") && (index < 0 || index >= len(w.Bikes)) {
		return "无效的车辆"
	}
	if p.Lock > 0 && id != "horn" && id != "bell" {
		return ""
	}
	car := w.car(p.ID)
	if id == "cart" || id == "horn" {
		if index < 0 || index > len(w.Fleet) {
			return "无效的车辆"
		}
		c := w.at(index)
		if car != nil && car != c || w.mount(p.ID) != nil {
			return "请先下车"
		}
		q := c.nearest(p)
		if car == nil && (c.airborne() || c.Deck != p.Deck || p.inside() || math.Hypot(p.X-q.x, p.Z-q.z) > 1.03) {
			return "再靠近一点"
		}
		return w.board(c, p, id == "horn")
	}
	if car != nil {
		return "请先下车"
	}
	if p.Deck > 0 {
		return "请到街道上再互动"
	}
	if index < 0 || index >= len(w.Bikes) {
		return "无效的车辆"
	}
	b := &w.Bikes[index]
	if (id == "bike" || id == "bell") && b.Deck != p.Deck {
		return "再靠近一点"
	}
	if owned := w.mount(p.ID); owned != nil && (owned != b || id != "bike" && id != "bell") {
		return "请先下车"
	}
	t, ok := w.locate(p, id, b)
	if !ok {
		return "再靠近一点"
	}
	play := func(k string) { w.sound(k, t.x, t.z) }
	switch id {
	case "bell", "bike":
		if b.Owner != 0 && b.Owner != p.ID {
			return "自行车正在使用中"
		}
		if id == "bell" {
			if w.Tick >= p.bellAfter {
				b.Bell = 1.1
				p.bellAfter = w.Tick + 33
				play("bike")
			}
			return ""
		}
		if b.Owner == p.ID {
			if math.Abs(b.Speed) > .85 {
				play("stop")
			}
			b.Speed = 0
			spot, ok := w.park(b, p)
			if !ok {
				return "这里没有落脚的空地"
			}
			p.X, p.Z = spot.x, spot.z
			b.release()
			play("stand")
		} else {
			b.Owner = p.ID
			p.X, p.Z = b.X, b.Z
			b.Bell = 1.1
			play("bike")
		}
		p.Angle, p.facing = b.Angle, b.Angle
		p.Walk, p.Reach, p.vx, p.vz = 0, 0, 0, 0
		p.Lock = .35
		return ""
	case "door":
		if w.Open && w.inDoor() {
			return "门口有人，暂时无法关门"
		}
		w.Open = !w.Open
		if w.Open {
			play("open")
		} else {
			play("close")
		}
	case "umbrella":
		if w.Umbrella == p.ID {
			w.Umbrella = 0
		} else if w.Umbrella == 0 {
			w.Umbrella = p.ID
		} else {
			return "红伞已经借出"
		}
		play("umbrella")
	case "machine":
		if w.Ready {
			p.Can = true
			w.Ready = false
			play("take")
		} else if w.Vend == 0 {
			w.Vend = .571
			play("vend")
		} else {
			return ""
		}
	case "bin":
		if p.Can {
			advanceTask(p, "recycle")
		}
		p.Can = false
		play("bin")
	case "rack":
		p.Basket = !p.Basket
		play("wrap")
	case "till":
		p.Paid = p.Basket
		p.Basket = false
		w.Till = 1.14
		play("till")
	}
	p.facing = math.Atan2(t.x-p.X, t.z-p.Z)
	p.Lock = .228
	p.Reach = .49
	return ""
}
