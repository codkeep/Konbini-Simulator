package main

import (
	"math"
	"math/rand"
)

const (
	zombieMoonCycleTicks     = int64(15 * 60 * 100)
	zombieMoonTicks          = int64(120 * 100)
	zombieSpawnTicks         = int64(7 * 100)
	zombieVehicleHitCooldown = int64(22)
	zombieVehicleHitSpeed    = 1.15
	zombieRadius             = .28
	zombieMaxCount           = 36
	zombieMoonMaxCount       = 96
	zombieNavCell            = 2.
	zombieGatherRange        = 20.
	zombieDayReserve         = 24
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
	motion       unitMotion
}

type zombieTuning struct {
	HP                         int
	Speed                      float64
	MarchSpeed, MoonMarchSpeed float64
	Damage                     int
	Reach                      float64
	Cooldown                   int64
	Radius                     float64
}

var zombieKinds = map[string]zombieTuning{
	"walker": {HP: 60, Speed: .82, MarchSpeed: 2.2, MoonMarchSpeed: 4.4, Damage: 10, Reach: .72, Cooldown: 105, Radius: .28},
	"runner": {HP: 40, Speed: 1.55, MarchSpeed: 2.8, MoonMarchSpeed: 5.6, Damage: 14, Reach: .68, Cooldown: 62, Radius: .24},
	"brute":  {HP: 140, Speed: .52, MarchSpeed: 1.8, MoonMarchSpeed: 3.4, Damage: 26, Reach: .86, Cooldown: 135, Radius: .42},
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
	z := &zombie{ID: w.nextZombieID, Kind: kind, X: q.x, Z: q.z, Angle: rand.Float64() * 2 * math.Pi, HP: tuning.HP, MaxHP: tuning.HP, spawnedAt: w.Tick, moonBorn: moon}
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
	if !w.FullMoon {
		w.FullMoon = true
		w.reclaimAt = 0
		w.MoonAt = w.Tick + zombieMoonTicks
		w.nextSpawn = w.Tick + 85
		w.sound("moon-rise", 0, 0)
		for i := 0; i < 24; i++ {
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
// The grace deadline bounds cleanup even if all 96 zombies stay near players.
func (w *world) retireZombieCandidate(nearbyAllowed bool) *zombie {
	var candidate *zombie
	best := math.Inf(-1)
	for _, z := range w.Zombies {
		if !z.alive() {
			continue
		}
		distance := w.zombiePlayerDistance(z)
		if !nearbyAllowed && distance <= zombieGatherRange+4 {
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
		for i := 0; i < 4 && w.zombieCount(true) > zombieDayReserve; i++ {
			z := w.retireZombieCandidate(w.Tick >= w.reclaimAt)
			if z == nil {
				break
			}
			w.retireZombie(z)
		}
		if w.zombieCount(true) <= zombieDayReserve {
			w.reclaimAt = 0
		}
	}
	for _, z := range w.Zombies {
		if z.alive() && w.Tick-z.spawnedAt >= zombieLifetime && w.zombiePlayerDistance(z) > zombieGatherRange+4 {
			w.retireZombie(z)
		}
	}
}

func (w *world) zombieTargetable(p *player) bool {
	return p != nil && p.HP > 0 && p.Deck == 0 && p.GuardUntil <= w.Tick && w.car(p.ID) == nil && w.mount(p.ID) == nil
}

func (w *world) nearestZombieTarget(z *zombie) *player {
	var target *player
	best := math.Inf(1)
	for _, p := range w.Players {
		if !w.zombieTargetable(p) {
			continue
		}
		distance := math.Hypot(p.X-z.X, p.Z-z.Z)
		if distance < best {
			best, target = distance, p
		}
	}
	return target
}

// This query only reads buildings, props and vehicles. Zombies have no damage
// or force path into scene objects, so even a brute cannot damage or move them.
func (w *world) zombiePathClear(from, to point, bodyRadius float64) bool {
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
		if w.vehicleContact(&q, bodyRadius, nil, false) {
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

// One shared flood field per second keeps up to 96 zombies navigating around
// buildings without doing a separate full-map search for every AI every tick.
func (w *world) updateZombieNavigation() {
	if len(w.Players) == 0 || (w.navSize != 0 && w.Tick < w.navAt) {
		return
	}
	w.navAt = w.Tick + 100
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
	}
	w.navQueue = w.navQueue[:0]
	for _, p := range w.Players {
		if !w.zombieTargetable(p) {
			continue
		}
		index := w.zombieNavIndex(p.X, p.Z)
		cx, cz := index%w.navSize, index/w.navSize
		best, seed := math.Inf(1), -1
		for z := cz - 2; z <= cz+2; z++ {
			for x := cx - 2; x <= cx+2; x++ {
				if x < 0 || z < 0 || x >= w.navSize || z >= w.navSize {
					continue
				}
				candidate := z*w.navSize + x
				if !w.navWalk[candidate] {
					continue
				}
				q := w.zombieNavPoint(candidate)
				distance := math.Hypot(q.x-p.X, q.z-p.Z)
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
	for head := 0; head < len(w.navQueue); head++ {
		index := w.navQueue[head]
		x, z := index%w.navSize, index/w.navSize
		for direction, offset := range zombieNavOffsets {
			nx, nz := x+offset[0], z+offset[1]
			if nx < 0 || nz < 0 || nx >= w.navSize || nz >= w.navSize {
				continue
			}
			next := nz*w.navSize + nx
			if w.navLinks[index][direction] && w.navDistance[next] < 0 {
				w.navDistance[next] = w.navDistance[index] + 1
				w.navQueue = append(w.navQueue, next)
			}
		}
	}
}

func (w *world) zombieWaypoint(z *zombie, target *player) point {
	goal := point{target.X, target.Z}
	from := point{z.X, z.Z}
	if w.navSize == 0 || math.Hypot(goal.x-from.x, goal.z-from.z) < 3 && !w.shielded(from, goal, 0) {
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

func (w *world) moveZombie(z *zombie, target *player) {
	tuning := z.tuning()
	if target == nil || w.Tick < z.stunUntil {
		return
	}
	dx, dz := target.X-z.X, target.Z-z.Z
	distance := math.Hypot(dx, dz)
	if distance < .001 {
		return
	}
	speed := tuning.Speed
	if w.FullMoon {
		speed *= 1.25
	}
	// Long-distance assembly is separate from close-range combat balance.
	if distance > zombieGatherRange {
		speed = tuning.MarchSpeed
		if w.FullMoon {
			speed = tuning.MoonMarchSpeed
		}
	}
	if distance <= tuning.Reach*.78 && !w.shielded(point{z.X, z.Z}, point{target.X, target.Z}, 0) {
		z.Angle = math.Atan2(dx, dz)
		return
	}
	if w.Tick >= z.steerAt {
		goal := w.zombieWaypoint(z, target)
		z.steerYaw = math.Atan2(goal.x-z.X, goal.z-z.Z)
		z.steerAt = w.Tick + 20
		// Prefer a clear short look-ahead, trying a stable side around vehicles.
		side := 1.
		if z.ID%2 == 0 {
			side = -1
		}
		for _, offset := range [...]float64{0, .55, -.55, 1.1, -1.1, 1.65, -1.65, 2.2, -2.2} {
			yaw := z.steerYaw + side*offset
			goal := point{z.X + math.Sin(yaw)*.65, z.Z + math.Cos(yaw)*.65}
			if w.zombiePathClear(point{z.X, z.Z}, goal, tuning.Radius) {
				z.steerYaw = yaw
				break
			}
		}
	}
	z.Angle = turn(z.Angle + turn(z.steerYaw-z.Angle)*ease(12))
	dx, dz = math.Sin(z.steerYaw)*speed, math.Cos(z.steerYaw)*speed
	q := point{z.X + dx*dt, z.Z + dz*dt}
	if w.zombiePathClear(point{z.X, z.Z}, q, tuning.Radius) {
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
	if distance > tuning.Reach || target.JumpY > 1.05 {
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
		if !w.FullMoon && w.zombieCount(true) >= zombieMaxCount {
			if z := w.retireZombieCandidate(false); z != nil && w.Tick-z.spawnedAt >= 45*100 {
				w.retireZombie(z)
			}
		}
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
		target := w.playerByID(z.targetID)
		if !w.zombieTargetable(target) || (w.Tick+int64(z.ID))%25 == 0 {
			target = w.nearestZombieTarget(z)
			z.targetID = 0
			if target != nil {
				z.targetID = target.ID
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

func (w *world) hurtZombie(z *zombie, dir float64, spec *weaponSpec) {
	if z == nil || !z.alive() || spec == nil || spec.Damage <= 0 {
		return
	}
	z.Hit = w.Tick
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
	z.HP = 0
	z.deadUntil = w.Tick + 90
	w.Sounds = append(w.Sounds, sound{Kind: "zombie-death", Voice: z.Kind, X: z.X, Z: z.Z, Y: 1.2})
}

// hitZombieByVehicle keeps vehicle impacts separate from weapon damage. Vehicles
// do not take damage here; only the zombie receives speed-based damage and force.
func (w *world) hitZombieByVehicle(z *zombie, dir, speed float64) {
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
	z.stunUntil = w.Tick + int64(clamp(14+speed*5, 14, 32))
	z.steerAt = 0
	z.HP -= damage
	w.sound("impact", z.X, z.Z)
	if z.HP > 0 {
		return
	}
	z.HP = 0
	z.deadUntil = w.Tick + 90
	w.Sounds = append(w.Sounds, sound{Kind: "zombie-death", Voice: z.Kind, X: z.X, Z: z.Z, Y: 1.2})
}

// Vehicle impacts may start with a zombie inside the vehicle footprint. The
// normal navigation query treats every vehicle as an obstacle, so this shove
// query deliberately checks only scene geometry and leaves vehicles untouched.
func (w *world) zombieShoveClear(from, to point, bodyRadius float64) bool {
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
		for _, prop := range w.Props {
			if math.Hypot(q.x-prop.X, q.z-prop.Z) < bodyRadius+.41 {
				return false
			}
		}
	}
	return true
}
