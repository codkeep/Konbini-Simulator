package main

import (
	"math"
	"math/rand"
)

const (
	zombieMoonCycleTicks     = int64(15 * 60 * 100)
	zombieMoonTicks          = int64(5 * 60 * 100)
	zombieSpawnTicks         = int64(7 * 100)
	zombieVehicleHitCooldown = int64(22)
	zombieVehicleHitSpeed    = 1.15
	zombieRadius             = .28
	zombieMaxCount           = 10
	zombieMoonMaxCount       = 40
	zombieNavCell            = 2.
	zombieSightRange         = 20.
	zombieRetireGrace        = int64(30 * 100)
	zombieLifetime           = int64(6 * 60 * 100)
)

// zombieState is embedded in world so its exported fields are included in the
// existing JSON world snapshot. The added fields are optional for old clients.
type zombieState struct {
	Zombies  []*zombie
	FullMoon bool
	MoonAt   int64

	nextZombieID int
	nextSpawn    int64
	navSize      int
	navWalk      []bool
	navLinks     [][4]bool
	navDistance  []int
	navQueue     []int
	navAt        int64
	reclaimAt    int64
	populationAt int64
}

type zombie struct {
	ID          int
	Kind        string
	X, Z, Angle float64
	HP, MaxHP   int
	Attack      int64 `json:",omitempty"`
	Hit         int64 `json:",omitempty"`

	deadUntil    int64
	stunUntil    int64
	vehicleHitAt int64
	steerAt      int64
	steerYaw     float64
	targetID     int
	spawnedAt    int64
	moonBorn     bool
	inbound      bool // perimeter walk ends on first sighting
	Revealed     bool `json:",omitempty"`
	motion       unitMotion
}

type zombieTuning struct {
	HP               int
	Speed, MoonSpeed float64
	Damage           int
	Reach            float64
	Cooldown         int64
	Radius           float64
}

var zombieKinds = map[string]zombieTuning{
	"walker": {HP: 60, Speed: 2.2, MoonSpeed: 4.4, Damage: 10, Reach: .72, Cooldown: 105, Radius: .28},
	"runner": {HP: 40, Speed: 3.2, MoonSpeed: 5.6, Damage: 14, Reach: .68, Cooldown: 62, Radius: .24},
	"brute":  {HP: 140, Speed: 1.8, MoonSpeed: 3.4, Damage: 26, Reach: .86, Cooldown: 135, Radius: .42},
}

var zombieBiteSpec = weaponSpec{
	ID: "zombie-bite", Name: "Zombie Bite", Kind: "bite",
	Reach: .72, Push: .08, Damage: 10, Windup: 0, Active: 1, Cooldown: 1,
}

func (w *world) initZombies() {
	w.zombieState = zombieState{Zombies: make([]*zombie, 0)}
	w.FullMoon = false
	w.MoonAt = zombieMoonCycleTicks
	w.nextSpawn = 120
	for i := 0; i < 3; i++ {
		w.spawnZombie("", false)
	}
}

func (z *zombie) tuning() zombieTuning {
	if t, ok := zombieKinds[z.Kind]; ok {
		return t
	}
	return zombieKinds["walker"]
}

func (z *zombie) alive() bool { return z != nil && z.HP > 0 }

func (w *world) zombieCount(aliveOnly bool) int {
	count := 0
	for _, z := range w.Zombies {
		if !aliveOnly || z.alive() {
			count++
		}
	}
	return count
}

func (w *world) zombieSpawnPoint(bodyRadius float64) (point, bool) {
	// Spawn on the outer ring so the city is approached from the perimeter.
	limit := math.Max(2, district.Half-2.2)
	for attempt := 0; attempt < 48; attempt++ {
		offset := rand.Float64()*(limit*2-2) - limit + 1
		var q point
		switch rand.Intn(4) {
		case 0:
			q = point{-limit, offset}
		case 1:
			q = point{limit, offset}
		case 2:
			q = point{offset, -limit}
		default:
			q = point{offset, limit}
		}
		if !w.FullMoon && crossesZombieSafeZone(q, q, bodyRadius) {
			continue
		}
		if !clearStreet(q, bodyRadius+.06) || w.vehicleContact(&q, bodyRadius+.06, nil, false) {
			continue
		}
		occupied := false
		for _, p := range w.Players {
			if p.HP > 0 && p.Deck == 0 && math.Hypot(p.X-q.x, p.Z-q.z) < 7 {
				occupied = true
				break
			}
		}
		if occupied {
			continue
		}
		for _, z := range w.Zombies {
			if z.alive() && math.Hypot(z.X-q.x, z.Z-q.z) < 1.1 {
				occupied = true
				break
			}
		}
		if !occupied {
			return q, true
		}
	}
	return point{}, false
}

func (w *world) spawnZombie(kind string, moon bool) *zombie {
	limit := zombieMaxCount
	if moon {
		limit = zombieMoonMaxCount
	}
	if w.zombieCount(true) >= limit {
		return nil
	}
	if kind == "" {
		roll := rand.Intn(100)
		switch {
		case moon && roll < 24:
			kind = "brute"
		case moon && roll < 60:
			kind = "runner"
		case roll < 20:
			kind = "runner"
		default:
			kind = "walker"
		}
	}
	tuning, ok := zombieKinds[kind]
	if !ok {
		kind, tuning = "walker", zombieKinds["walker"]
	}
	q, ok := w.zombieSpawnPoint(tuning.Radius)
	if !ok {
		return nil
	}
	w.nextZombieID++
	z := &zombie{ID: w.nextZombieID, Kind: kind, X: q.x, Z: q.z, Angle: rand.Float64() * 2 * math.Pi, HP: tuning.HP, MaxHP: tuning.HP, spawnedAt: w.Tick, moonBorn: moon, inbound: !moon}
	w.Zombies = append(w.Zombies, z)
	return z
}

func (w *world) updateMoon() {
	if w.MoonAt == 0 {
		w.MoonAt = zombieMoonCycleTicks
	}
	if w.Tick < w.MoonAt {
		return
	}
	w.navAt = 0
	for _, z := range w.Zombies {
		if !z.alive() {
			continue
		}
		z.targetID, z.steerAt, z.inbound = 0, 0, false
		// End the wave inside restored refuges without teleporting, awarding
		// a kill or leaving a live attacker there during the population grace.
		q := point{z.X, z.Z}
		if w.FullMoon && crossesZombieSafeZone(q, q, z.tuning().Radius) {
			w.retireZombie(z)
		}
	}
	if !w.FullMoon {
		w.FullMoon = true
		w.reclaimAt = 0
		w.MoonAt = w.Tick + zombieMoonTicks
		w.nextSpawn = w.Tick + 85
		w.sound("moon-rise", 0, 0)
		for i, missing := 0, zombieMoonMaxCount-w.zombieCount(true); i < missing; i++ {
			// The opening wave always contains all three variants.
			w.spawnZombie([3]string{"walker", "runner", "brute"}[i%3], true)
		}
		return
	}
	w.FullMoon = false
	w.MoonAt = w.Tick + zombieMoonCycleTicks - zombieMoonTicks
	w.nextSpawn = w.Tick + zombieSpawnTicks
	w.reclaimAt = w.Tick + zombieRetireGrace
}

func (w *world) zombiePlayerDistance(z *zombie) float64 {
	nearest := math.Inf(1)
	for _, p := range w.Players {
		if p.HP > 0 && p.Deck == 0 && !w.playerInAir(p) {
			nearest = math.Min(nearest, math.Hypot(z.X-p.X, z.Z-p.Z))
		}
	}
	return nearest
}

func (w *world) retireZombie(z *zombie) {
	// Keep the corpse briefly so clients see a continuous exit animation.
	z.HP, z.Hit, z.deadUntil = 0, w.Tick, w.Tick+90
}

// Prefer retiring distant moon-wave spawns; nearby fights get a grace period.
// The grace deadline bounds cleanup even if the entire wave stays near players.
func (w *world) retireZombieCandidate(nearbyAllowed bool) *zombie {
	var candidate *zombie
	best := math.Inf(-1)
	for _, z := range w.Zombies {
		if !z.alive() {
			continue
		}
		distance := w.zombiePlayerDistance(z)
		if !nearbyAllowed && distance <= zombieSightRange+4 {
			continue
		}
		score := math.Min(distance, district.Half*3) + float64(w.Tick-z.spawnedAt)*.001
		if z.moonBorn {
			score += district.Half * 4
		}
		if score > best {
			candidate, best = z, score
		}
	}
	return candidate
}

func (w *world) updateZombiePopulation() {
	if w.FullMoon || w.Tick < w.populationAt {
		return
	}
	w.populationAt = w.Tick + 100
	if w.reclaimAt != 0 {
		for i := 0; i < 4 && w.zombieCount(true) > zombieMaxCount; i++ {
			z := w.retireZombieCandidate(w.Tick >= w.reclaimAt)
			if z == nil {
				break
			}
			w.retireZombie(z)
		}
		if w.zombieCount(true) <= zombieMaxCount {
			w.reclaimAt = 0
		}
	}
	for _, z := range w.Zombies {
		if z.alive() && w.Tick-z.spawnedAt >= zombieLifetime && w.zombiePlayerDistance(z) > zombieSightRange+4 {
			w.retireZombie(z)
		}
	}
}

func (w *world) zombieTargetable(p *player) bool {
	// Occupants track their seats every tick. Pursue them on the ground, even
	// when the vehicle itself shields them from bites.
	return p != nil && p.HP > 0 && p.Deck == 0 && p.GuardUntil <= w.Tick && !w.zombieSafe(p)
}

func (w *world) nearestZombieTarget(z *zombie) *player {
	var target *player
	best := math.Inf(1)
	for _, p := range w.Players {
		distance := math.Hypot(p.X-z.X, p.Z-z.Z)
		if distance >= best || !w.FullMoon && distance > zombieSightRange || !w.zombieTargetable(p) {
			continue
		}
		if !w.FullMoon && (w.playerInAir(p) || w.shieldedFor(point{z.X, z.Z}, point{p.X, p.Z}, 0, p)) {
			continue
		}
		best, target = distance, p
	}
	return target
}

// This query only reads buildings, props and vehicles. Zombies have no damage
// or force path into scene objects, so even a brute cannot damage or move them.
func (w *world) zombiePathClear(from, to point, bodyRadius float64) bool {
	return w.zombieTravelClear(from, to, bodyRadius, true)
}

// A vehicle impact may start inside the vehicle itself. Only that type of
// displacement skips traffic; it still respects walls and safe zones.
func (w *world) zombieShoveClear(from, to point, bodyRadius float64) bool {
	return w.zombieTravelClear(from, to, bodyRadius, false)
}

func (w *world) zombieTravelClear(from, to point, bodyRadius float64, checkTraffic bool) bool {
	if !w.FullMoon && crossesZombieSafeZone(from, to, bodyRadius) {
		return false
	}
	distance := math.Hypot(to.x-from.x, to.z-from.z)
	steps := int(math.Ceil(distance / .18))
	if steps < 1 {
		steps = 1
	}
	for step := 1; step <= steps; step++ {
		t := float64(step) / float64(steps)
		q := point{from.x + (to.x-from.x)*t, from.z + (to.z-from.z)*t}
		if math.Max(math.Abs(q.x), math.Abs(q.z))+bodyRadius >= district.Half-.035 || blocked(&q, bodyRadius, true) {
			return false
		}
		for _, side := range [...]float64{-1, 1} {
			panel := box{doorX + side*(.491+.952*w.Door), doorZ, .99, .114, 0}
			if panel.push(&q, bodyRadius) {
				return false
			}
		}
		if checkTraffic && w.vehicleContact(&q, bodyRadius, nil, false) {
			return false
		}
		for _, prop := range w.Props {
			if math.Hypot(q.x-prop.X, q.z-prop.Z) < bodyRadius+.41 {
				return false
			}
		}
	}
	return true
}

func (w *world) zombieNavPoint(index int) point {
	return point{
		-district.Half + (float64(index%w.navSize)+.5)*zombieNavCell,
		-district.Half + (float64(index/w.navSize)+.5)*zombieNavCell,
	}
}

func (w *world) zombieNavIndex(x, z float64) int {
	column := int(clamp(math.Floor((x+district.Half)/zombieNavCell), 0, float64(w.navSize-1)))
	row := int(clamp(math.Floor((z+district.Half)/zombieNavCell), 0, float64(w.navSize-1)))
	return row*w.navSize + column
}

var zombieNavOffsets = [...][2]int{{-1, 0}, {1, 0}, {0, -1}, {0, 1}}

func zombieNavSegmentClear(from, to point) bool {
	for _, b := range walls {
		b.w += .88
		b.d += .88
		if b.crosses(from, to) {
			return false
		}
	}
	dx, dz := to.x-from.x, to.z-from.z
	for _, p := range poles {
		t := clamp(((p.x-from.x)*dx+(p.z-from.z)*dz)/math.Max(1e-9, dx*dx+dz*dz), 0, 1)
		if math.Hypot(from.x+t*dx-p.x, from.z+t*dz-p.z) <= p.r+.44 {
			return false
		}
	}
	return true
}

// The ordinary perimeter walk uses a fixed field to inner street junctions.
// Only the horde gets a live field seeded by player and vehicle positions.
func (w *world) updateZombieNavigation() {
	if len(w.Players) == 0 || (w.navSize != 0 && w.Tick < w.navAt) {
		return
	}
	w.navAt = w.Tick + 25
	if w.navSize == 0 {
		w.navSize = int(math.Ceil(2 * district.Half / zombieNavCell))
		if w.navSize < 1 {
			w.navSize = 1
		}
		cells := w.navSize * w.navSize
		w.navWalk = make([]bool, cells)
		w.navLinks = make([][4]bool, cells)
		w.navDistance = make([]int, cells)
		w.navQueue = make([]int, 0, cells)
		for index := range w.navWalk {
			q := w.zombieNavPoint(index)
			w.navWalk[index] = math.Max(math.Abs(q.x), math.Abs(q.z))+.44 < district.Half && !blocked(&q, .44, true)
		}
		for index, walkable := range w.navWalk {
			if !walkable {
				continue
			}
			x, z := index%w.navSize, index/w.navSize
			for direction, offset := range zombieNavOffsets {
				nx, nz := x+offset[0], z+offset[1]
				if nx < 0 || nz < 0 || nx >= w.navSize || nz >= w.navSize {
					continue
				}
				next := nz*w.navSize + nx
				w.navLinks[index][direction] = w.navWalk[next] && zombieNavSegmentClear(w.zombieNavPoint(index), w.zombieNavPoint(next))
			}
		}
	}
	for index := range w.navDistance {
		w.navDistance[index] = -1
		if !w.FullMoon {
			q := w.zombieNavPoint(index)
			if crossesZombieSafeZone(q, q, .44) {
				w.navDistance[index] = -2
			}
		}
	}
	w.navQueue = w.navQueue[:0]
	seedAt := func(px, pz float64) {
		index := w.zombieNavIndex(px, pz)
		cx, cz := index%w.navSize, index/w.navSize
		best, seed := math.Inf(1), -1
		for z := cz - 2; z <= cz+2; z++ {
			for x := cx - 2; x <= cx+2; x++ {
				if x < 0 || z < 0 || x >= w.navSize || z >= w.navSize {
					continue
				}
				candidate := z*w.navSize + x
				if !w.navWalk[candidate] || w.navDistance[candidate] == -2 {
					continue
				}
				q := w.zombieNavPoint(candidate)
				distance := math.Hypot(q.x-px, q.z-pz)
				if distance < best {
					best, seed = distance, candidate
				}
			}
		}
		if seed >= 0 && w.navDistance[seed] < 0 {
			w.navDistance[seed] = 0
			w.navQueue = append(w.navQueue, seed)
		}
	}
	if w.FullMoon {
		for _, p := range w.Players {
			if w.zombieTargetable(p) {
				seedAt(p.X, p.Z)
			}
		}
	} else {
		w.navAt = w.MoonAt
		for _, j := range line.Junctions {
			if math.Max(math.Abs(j.X), math.Abs(j.Z)) <= 40 {
				seedAt(j.X, j.Z)
			}
		}
	}
	for head := 0; head < len(w.navQueue); head++ {
		index := w.navQueue[head]
		x, z := index%w.navSize, index/w.navSize
		for direction, offset := range zombieNavOffsets {
			nx, nz := x+offset[0], z+offset[1]
			if nx < 0 || nz < 0 || nx >= w.navSize || nz >= w.navSize {
				continue
			}
			next := nz*w.navSize + nx
			if w.navLinks[index][direction] && w.navDistance[next] == -1 {
				w.navDistance[next] = w.navDistance[index] + 1
				w.navQueue = append(w.navQueue, next)
			}
		}
	}
}

func (w *world) zombieWaypoint(z *zombie, goal point) point {
	from := point{z.X, z.Z}
	if w.navSize == 0 {
		return goal
	}
	index := w.zombieNavIndex(z.X, z.Z)
	if w.navDistance[index] == 0 {
		return goal
	}
	cx, cz := index%w.navSize, index/w.navSize
	best := math.Inf(1)
	for _, offset := range [...][2]int{{0, 0}, {-1, 0}, {1, 0}, {0, -1}, {0, 1}, {-1, -1}, {-1, 1}, {1, -1}, {1, 1}} {
		x, row := cx+offset[0], cz+offset[1]
		if x < 0 || row < 0 || x >= w.navSize || row >= w.navSize {
			continue
		}
		next := row*w.navSize + x
		if w.navDistance[next] < 0 || w.navDistance[index] >= 0 && w.navDistance[next] >= w.navDistance[index] {
			continue
		}
		q := w.zombieNavPoint(next)
		score := float64(w.navDistance[next])*zombieNavCell + math.Hypot(q.x-z.X, q.z-z.Z)
		if score < best && w.zombiePathClear(from, q, z.tuning().Radius) {
			best, goal = score, q
		}
	}
	return goal
}

func (w *world) zombieSteering(z *zombie, target *player, distance, bodyRadius float64) float64 {
	from := point{z.X, z.Z}
	const lookAhead = .65
	// Close right up to the occupied vehicle instead of swerving away from
	// its hull. The movement step still checks every physical obstacle.
	if distance < 8 {
		probe := from
		if c := w.car(target.ID); c != nil {
			body := box{c.X, c.Z, c.spec().W, c.spec().D, c.Angle}
			if body.push(&probe, bodyRadius+lookAhead) {
				return math.Atan2(target.X-z.X, target.Z-z.Z)
			}
		} else if b := w.mount(target.ID); b != nil && b.push(&probe, bodyRadius+lookAhead) {
			return math.Atan2(target.X-z.X, target.Z-z.Z)
		}
	}
	goal := point{target.X, target.Z}
	if w.FullMoon && (distance >= 8 || w.shieldedFor(from, goal, 0, target)) {
		goal = w.zombieWaypoint(z, goal)
	}
	return w.zombieHeading(z, goal, bodyRadius)
}

func (w *world) zombieHeading(z *zombie, goal point, bodyRadius float64) float64 {
	from := point{z.X, z.Z}
	const lookAhead = .65
	heading := math.Atan2(goal.x-z.X, goal.z-z.Z)
	side := 1.
	if z.ID%2 == 0 {
		side = -1
	}
	for _, offset := range [...]float64{0, .55, -.55, 1.1, -1.1, 1.65, -1.65, 2.2, -2.2} {
		yaw := heading + side*offset
		q := point{z.X + math.Sin(yaw)*lookAhead, z.Z + math.Cos(yaw)*lookAhead}
		if w.zombiePathClear(from, q, bodyRadius) {
			return yaw
		}
	}
	return heading
}

func (w *world) moveZombie(z *zombie, target *player) {
	tuning := z.tuning()
	if w.Tick < z.stunUntil {
		return
	}
	if target == nil {
		if !z.inbound || w.FullMoon || w.navSize == 0 {
			return
		}
		if w.Tick >= z.steerAt {
			from := point{z.X, z.Z}
			goal := w.zombieWaypoint(z, from)
			if goal == from {
				z.inbound = false
				return
			}
			z.steerYaw = w.zombieHeading(z, goal, tuning.Radius)
			z.steerAt = w.Tick + 10
		}
		w.advanceZombie(z, tuning.Speed, tuning.Radius)
		return
	}
	dx, dz := target.X-z.X, target.Z-z.Z
	distance := math.Hypot(dx, dz)
	if distance < .001 {
		return
	}
	speed := tuning.Speed
	if w.FullMoon {
		speed = tuning.MoonSpeed
	}
	if distance <= tuning.Reach*.78 && !w.shielded(point{z.X, z.Z}, point{target.X, target.Z}, 0) {
		z.Angle = math.Atan2(dx, dz)
		return
	}
	if w.Tick >= z.steerAt {
		z.steerYaw = w.zombieSteering(z, target, distance, tuning.Radius)
		z.steerAt = w.Tick + 10
	}
	w.advanceZombie(z, speed, tuning.Radius)
}

func (w *world) advanceZombie(z *zombie, speed, bodyRadius float64) {
	z.Angle = turn(z.Angle + turn(z.steerYaw-z.Angle)*ease(12))
	dx, dz := math.Sin(z.steerYaw)*speed, math.Cos(z.steerYaw)*speed
	q := point{z.X + dx*dt, z.Z + dz*dt}
	if w.zombiePathClear(point{z.X, z.Z}, q, bodyRadius) {
		z.X, z.Z = q.x, q.z
	} else {
		z.steerAt = 0
	}
}

func (w *world) attackZombie(z *zombie, target *player) {
	tuning := z.tuning()
	if w.Tick < z.stunUntil || !w.zombieTargetable(target) {
		return
	}
	if w.FullMoon {
		tuning.Cooldown = tuning.Cooldown * 2 / 3
		tuning.Damage = tuning.Damage * 3 / 2
	}
	distance := math.Hypot(target.X-z.X, target.Z-z.Z)
	if distance > tuning.Reach || target.JumpY > 1.05 || w.car(target.ID) != nil || w.mount(target.ID) != nil {
		return
	}
	if w.shieldedFor(point{z.X, z.Z}, point{target.X, target.Z}, 0, nil) {
		return
	}
	if z.Attack != 0 && w.Tick-z.Attack < tuning.Cooldown {
		return
	}
	z.Attack = w.Tick
	w.Sounds = append(w.Sounds, sound{Kind: "zombie-attack", Voice: z.Kind, X: z.X, Z: z.Z, Y: 1.2})
	spec := zombieBiteSpec
	spec.Damage = tuning.Damage
	spec.Reach = tuning.Reach
	spec.Cooldown = tuning.Cooldown
	w.strike(target, math.Atan2(target.X-z.X, target.Z-z.Z), &spec)
}

func (w *world) moveZombies() {
	w.updateMoon()
	w.updateZombiePopulation()
	if w.nextSpawn == 0 || w.Tick >= w.nextSpawn {
		// A saturated daytime population must still turn over, rather than
		// permanently stopping perimeter spawns after the first wave.
		spawned := 1
		if w.FullMoon {
			spawned = 3 + rand.Intn(3)
		}
		for i := 0; i < spawned; i++ {
			w.spawnZombie("", w.FullMoon)
		}
		if w.FullMoon {
			w.nextSpawn = w.Tick + 85
		} else {
			w.nextSpawn = w.Tick + zombieSpawnTicks + int64(rand.Intn(300))
		}
	}
	w.updateZombieNavigation()
	live := w.Zombies[:0]
	for _, z := range w.Zombies {
		if z == nil {
			continue
		}
		if !z.alive() {
			if z.deadUntil == 0 {
				z.deadUntil = w.Tick + 90
			}
			if w.Tick < z.deadUntil {
				live = append(live, z)
			}
			continue
		}
		// Normal sight is evaluated before every step, not on the horde's
		// slower retarget timer. Losing sight also discards cached steering.
		var target *player
		if w.FullMoon {
			target = w.playerByID(z.targetID)
		}
		if target == nil || !w.zombieTargetable(target) || (w.Tick+int64(z.ID))%25 == 0 {
			target = w.nearestZombieTarget(z)
			previous := z.targetID
			z.targetID = 0
			if target != nil {
				z.targetID = target.ID
				z.inbound = false
			}
			if z.targetID != previous {
				z.steerAt = 0
			}
		}
		x0, z0 := z.X, z.Z
		w.moveZombie(z, target)
		z.motion.step = vec(z.X-x0, z.Z-z0)
		live = append(live, z)
	}
	w.Zombies = live
}

func (w *world) attackZombies() {
	for _, z := range w.Zombies {
		if z.alive() && z.targetID != 0 {
			w.attackZombie(z, w.playerByID(z.targetID))
		}
	}
}

func (w *world) hurtZombie(z *zombie, dir float64, spec *weaponSpec, owner int) {
	if z == nil || !z.alive() || spec == nil || spec.Damage <= 0 {
		return
	}
	z.Hit = w.Tick
	z.Revealed = true
	z.stunUntil = w.Tick + 14
	z.steerAt = 0
	z.HP -= spec.Damage
	if z.HP > 0 {
		from := point{z.X, z.Z}
		q := point{z.X + math.Sin(dir)*spec.Push*.1, z.Z + math.Cos(dir)*spec.Push*.1}
		if w.zombiePathClear(from, q, z.tuning().Radius) {
			z.X, z.Z = q.x, q.z
		}
		return
	}
	w.killZombie(z, owner)
}

func (w *world) killZombie(z *zombie, owner int) {
	w.awardKill(owner)
	if p := w.playerByID(owner); p != nil {
		advanceTask(p, "kill")
	}
	z.HP = 0
	z.deadUntil = w.Tick + 90
	w.Sounds = append(w.Sounds, sound{Kind: "zombie-death", Voice: z.Kind, X: z.X, Z: z.Z, Y: 1.2})
}

// hitZombieByVehicle keeps vehicle impacts separate from weapon damage. Vehicles
// do not take damage here; only the zombie receives speed-based damage and force.
func (w *world) hitZombieByVehicle(z *zombie, dir, speed float64, owner int) {
	if z == nil || !z.alive() || speed < zombieVehicleHitSpeed || z.vehicleHitAt > 0 && w.Tick-z.vehicleHitAt < zombieVehicleHitCooldown {
		return
	}
	z.vehicleHitAt = w.Tick

	damage := int(clamp((speed-zombieVehicleHitSpeed)*14+10, 10, 60))
	push := clamp(.3+speed*.18, .38, 1.25)
	from := point{z.X, z.Z}
	to := point{z.X + math.Sin(dir)*push, z.Z + math.Cos(dir)*push}
	if w.zombieShoveClear(from, to, z.tuning().Radius) {
		z.X, z.Z = to.x, to.z
	}
	z.Hit = w.Tick
	z.Revealed = true
	z.stunUntil = w.Tick + int64(clamp(14+speed*5, 14, 32))
	z.steerAt = 0
	z.HP -= damage
	w.sound("impact", z.X, z.Z)
	if z.HP <= 0 {
		w.killZombie(z, owner)
	}
}
