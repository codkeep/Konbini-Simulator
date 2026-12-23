package main

import (
	"bytes"
	"encoding/json"
	"math"
	"testing"
	"time"
)

func testHub(t *testing.T, path string) *hub {
	t.Helper()
	s, err := openProfileStore(path)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { s.db.Close() })
	return newHub(s)
}

func testGuest() *guest { return &guest{out: make(chan []byte, 32)} }

func enterAccount(t *testing.T, h *hub, account, nickname string) *guest {
	t.Helper()
	g := testGuest()
	if !h.login(g, command{Type: "login", Username: account, Password: "test-only", Name: nickname, Register: nickname != ""}) {
		t.Fatalf("login: %s", <-g.out)
	}
	<-g.out
	h.handleLobby(g, command{Type: "join"})
	if g.p == nil {
		t.Fatalf("join: %s", <-g.out)
	}
	var data struct {
		You    int
		Resume string
	}
	if err := json.Unmarshal(<-g.out, &data); err != nil || data.You != g.p.ID || data.Resume == "" || data.Resume != g.resumeKey {
		t.Fatal("missing private reconnect information", err)
	}
	return g
}

func TestPersistentPodium(t *testing.T) {
	path := t.TempDir() + "/scores.db"
	h := testHub(t, path)
	a := enterAccount(t, h, "private-a", "A")
	b := enterAccount(t, h, "private-b", "B")
	c := enterAccount(t, h, "private-c", "C")
	d := enterAccount(t, h, "private-d", "D")
	for _, id := range []int{c.p.ID, b.p.ID, c.p.ID, a.p.ID, d.p.ID} {
		h.w.awardKill(id)
	}
	c.quit = true
	h.remove(c)
	check := func(name string) {
		t.Helper()
		rows := h.w.Podium
		if len(rows) != 3 || rows[0].Name != name || rows[0].Score != 2 || rows[1].Name != "A" || rows[2].Name != "B" || d.p.Rank != 4 {
			t.Fatalf("incorrect global ranking: %+v, rank %d", rows, d.p.Rank)
		}
		frame, err := json.Marshal(h.w)
		if err != nil || bytes.Contains(frame, []byte("private-")) || bytes.Contains(frame, []byte(d.resumeKey)) || bytes.Contains(frame, []byte("Checkpoint")) {
			t.Fatal("private fields in snapshot", err)
		}
	}
	check("C")
	for _, g := range []*guest{a, b, d} {
		g.quit = true
		h.remove(g)
	}
	if len(h.w.Players) != 0 {
		t.Fatal("room not reset")
	}
	check("C")
	d = enterAccount(t, h, "private-d", "")
	check("C")
	d.quit = true
	h.remove(d)
	if err := h.store.db.Close(); err != nil {
		t.Fatal(err)
	}
	h = testHub(t, path)
	d = enterAccount(t, h, "private-d", "")
	check("C")
	c = testGuest()
	if !h.login(c, command{Type: "login", Username: "private-c", Password: "test-only"}) {
		t.Fatal("login")
	}
	h.handleLobby(c, command{Type: "rename", Name: "夜行"})
	check("夜行")
	h.handleLobby(c, command{Type: "join"})
	if c.p.Score != 2 || c.p.Rank != 1 || len(h.store.standings.ordered) != 4 {
		t.Fatal("duplicate or lost score after rename")
	}
	h.w.awardKill(d.p.ID)
	if d.p.Rank != 2 || h.w.Podium[1].Name != "D" {
		t.Fatal("tie order not preserved after restart")
	}
}

func TestResumeSession(t *testing.T) {
	h := testHub(t, t.TempDir()+"/sessions.db")
	g := enterAccount(t, h, "driver", "骑手")
	p := g.p
	p.Inventory.Task = jobs[5]
	advanceTask(p, "kill")
	p.Inventory.Weapons = []string{"bat"}
	p.Inventory.ActiveWeapon, p.Weapon = "bat", "bat"
	p.Inventory.Vehicles = []string{"bike-0"}
	visit(p, "warehouse")
	if err := deal(h.w, p, "warehouse", "take", "bike-0"); err != "" {
		t.Fatal(err)
	}
	b := &h.w.Bikes[len(h.w.Bikes)-1]
	b.Owner = p.ID
	p.X, p.Z, p.Can, p.Basket, p.keys = b.X, b.Z, true, true, forward
	h.w.Umbrella = p.ID
	cmd := command{Type: "resume", Username: g.account, Resume: g.resumeKey}
	bad := cmd
	bad.Resume = "wrong"
	if h.login(testGuest(), bad) || !h.clients[g] {
		t.Fatal("invalid key stole session")
	}
	// A half-open socket can be displaced, but can no longer send or remove.
	next := testGuest()
	if !h.login(next, cmd) {
		t.Fatal("live takeover")
	}
	if h.login(testGuest(), cmd) {
		t.Fatal("old resume key was not invalidated")
	}
	cmd.Resume = next.resumeKey
	h.handle(g, command{Type: "input", Keys: forward})
	h.remove(g)
	if p.keys != 0 || h.sessions[g.account] != next || len(h.clients) != 1 {
		t.Fatal("old socket still active")
	}
	h.remove(next)
	if len(h.clients) != 0 || len(h.parked) != 1 || p.keys != brake || p.GuardUntil <= h.w.Tick {
		t.Fatal("player not parked")
	}
	rejoined := testGuest()
	if !h.login(rejoined, cmd) || rejoined.p != p || len(h.w.Players) != 1 || len(h.parked) != 0 {
		t.Fatal("original player lost")
	}
	if h.w.mount(p.ID) != b || p.activeVehicle != "bike-0" || p.X != b.X || p.Z != b.Z || !p.Can || !p.Basket || h.w.Umbrella != p.ID || p.Weapon != "bat" || p.Inventory.Task.Progress != 1 || p.GuardUntil != 0 {
		t.Fatal("reconnect lost live state")
	}
	h.remove(rejoined)
	cmd.Resume = rejoined.resumeKey
	h.expire(rejoined.until.Add(-time.Millisecond))
	if len(h.parked) != 1 {
		t.Fatal("parked player released early")
	}
	h.expire(rejoined.until)
	if len(h.w.Players) != 0 || len(h.sessions) != 0 || len(h.parked) != 0 || len(h.w.Bikes) != 4 || h.login(testGuest(), cmd) {
		t.Fatal("expired session still holds resources")
	}
	fresh := enterAccount(t, h, "driver", "")
	if fresh.p.Weapon != "bat" || !hasItem(fresh.p.Inventory.Vehicles, "bike-0") || fresh.p.Inventory.Task.Progress != 1 || fresh.resumeKey == cmd.Resume {
		t.Fatal("expiry lost profile or reused a key")
	}
}

func TestCheckpointRecovery(t *testing.T) {
	path := t.TempDir() + "/checkpoints.db"
	h := testHub(t, path)
	g := enterAccount(t, h, "traveler", "旅人")
	p := g.p
	p.X, p.Z, p.Angle, p.HP, p.healAt = -1.25, 6.25, .72, 65, h.w.Tick+500
	p.Can, p.Basket, p.Paid = true, true, true
	p.Inventory.Task = jobs[5]
	h.w.killZombie(&zombie{Kind: "normal"}, p.ID)
	h.w.Umbrella = p.ID
	w := &h.w.Weapons[0]
	w.Owner, p.Weapon = p.ID, w.ID
	h.remove(g)
	if err := h.store.db.Close(); err != nil {
		t.Fatal(err)
	}
	h = testHub(t, path)
	q := enterAccount(t, h, "traveler", "").p
	if p.X != q.X || p.Z != q.Z || p.Angle != q.Angle || q.HP != 65 || q.healAt != 500 || !q.Can || !q.Basket || !q.Paid || q.Score != 1 || q.Inventory.Task.Progress != 1 || h.w.Umbrella != q.ID || h.w.ownedWeapon(q) == nil || q.Weapon != w.ID || len(q.Inventory.Weapons) > 0 {
		t.Fatalf("lost checkpoint: %+v", q)
	}
	// A different player now stands on the saved spot and owns the last copy.
	for i := range h.w.Weapons {
		if h.w.Weapons[i].ID == w.ID {
			h.w.Weapons[i].Owner = q.ID
		}
	}
	other := &player{ID: q.ID + 1}
	h.w.restore(other, q.Inventory.Checkpoint)
	if d := math.Hypot(q.X-other.X, q.Z-other.Z); d < .51 || d > 2 || other.Weapon != "" || h.w.Umbrella != q.ID {
		t.Fatal("overlap or shared item stolen", d)
	}
}

func TestCheckpointSurfaces(t *testing.T) {
	w := fresh()
	for _, q := range []point{{doorX, doorZ}, {-3.81, -1.5}, {w.Cart.X, w.Cart.Z}, {district.Half, 0}} {
		if w.canRestore(q, 0) {
			t.Fatal("unsafe restore point", q)
		}
	}
	if !w.canRestore(point{-1.4, -1.9}, 0) {
		t.Fatal("valid shop interior rejected")
	}
	roof := rooftops[0]
	if !w.canRestore(point{roof.x, roof.z}, 1) || w.canRestore(point{0, 0}, 1) {
		t.Fatal("roof layer")
	}
	bridge := line.Track[line.Bridge]
	if !w.canRestore(point{bridge[0], bridge[1]}, bridgeDeck) || w.canRestore(point{0, 0}, bridgeDeck) {
		t.Fatal("bridge layer")
	}
	p, _ := w.join("乘客")
	w.restore(p, &checkpoint{Rail: &railRider{Car: 1, Along: -carPitch, Seat: 1}})
	if w.Rail.Riders[p.ID].Car != 1 || w.Rail.Cars[1].Seats[1] != p.ID {
		t.Fatal("train rider not reattached")
	}
}

func TestDeadCheckpointRestoresAtSpawnWithoutSeat(t *testing.T) {
	w := fresh()
	inv := newInventory()
	inv.Checkpoint = &checkpoint{
		X: 90, Z: 80, Deck: 1, Down: 220,
		Rail: &railRider{Car: 1, Along: -carPitch, Seat: 1},
	}
	p, message := w.joinWithProfile("passenger", "traveler", inv)
	if message != "" {
		t.Fatal(message)
	}
	if p.HP != 0 || p.DownUntil != w.Tick+220 || w.car(p.ID) != nil || p.Deck != 0 || math.Abs(p.X-doorX) > 4.5 || p.Z < 3 || p.Z > 6.5 {
		t.Fatalf("old downed checkpoint restored off spawn or in a seat: %+v", p)
	}
}
