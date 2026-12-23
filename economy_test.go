package main

import (
	"bytes"
	"encoding/json"
	"testing"
)

func visit(p *player, id string) {
	a := district.Facilities[id]
	p.X, p.Z = a[0], a[1]
	if id == "taskNpc" {
		p.Z = -1.94
	}
}
func deal(w *world, p *player, target, action, item string) string {
	return w.apply(p, command{Type: "economy", Target: target, Action: action, Item: item})
}
func TestProfileRestart(t *testing.T) {
	path := t.TempDir() + "/test.db"
	open := func() *profileStore {
		s, err := openProfileStore(path)
		if err != nil {
			t.Fatal(err)
		}
		return s
	}
	s := open()
	h := newHub(s)
	guestFor := func() *guest { return &guest{out: make(chan []byte, 32)} }
	g := guestFor()
	if h.login(guestFor(), command{Type: "login", Username: "missing-nickname", Password: "restart-test", Register: true}) {
		t.Fatal("registration without nickname")
	}
	auth := command{Type: "login", Name: "游客", Username: "TestUser", Password: "restart-test", Register: true}
	if h.login(guestFor(), command{Type: "login", Name: "游客"}) || !h.login(g, auth) || h.login(guestFor(), auth) {
		t.Fatal("registration check")
	}
	auth.Register = false
	auth.Name = ""
	if h.login(guestFor(), auth) || g.p != nil || len(h.clients) != 0 || len(h.w.Players) != 0 {
		t.Fatal("account screen must reserve only the profile")
	}
	h.handleLobby(g, command{Type: "rename", Name: " 晚风  列车 "})
	if inv, err := s.load("testuser"); err != nil || inv.Nickname != "晚风 列车" || g.p != nil {
		t.Fatal("nickname not committed before joining", err, inv)
	}
	h.handleLobby(g, command{Type: "join"})
	if g.p == nil || g.p.Name != "晚风 列车" || h.login(guestFor(), auth) {
		t.Fatal("duplicate online login")
	}
	visit(g.p, "weaponShop")
	buy := command{Type: "economy", Target: "weaponShop", Action: "buy", Item: "bat"}
	h.handle(g, buy)
	inv, err := s.load("testuser")
	if err != nil || inv.Coins != 100 || !hasItem(inv.Weapons, "bat") {
		t.Fatal("purchase not committed", err, inv)
	}
	visit(g.p, "warehouse")
	h.handle(g, command{Type: "economy", Target: "warehouse", Action: "take", Item: "bat"})
	g.p.Inventory.Task = jobs[5]
	advanceTask(g.p, "kill")
	if changed, err := h.save(g); err != nil || !changed {
		t.Fatal("autosave", err)
	}
	if changed, err := h.save(g); err != nil || changed {
		t.Fatal("idle save", err)
	}
	frame, _ := json.Marshal(h.w)
	for _, secret := range []string{"testuser", "Inventory", "Task", "Coins", auth.Password} {
		if bytes.Contains(frame, []byte(secret)) {
			t.Fatal("leak", secret)
		}
	}
	h.remove(g)
	if err := s.db.Close(); err != nil {
		t.Fatal(err)
	}
	s = open()
	defer s.db.Close()
	h = newHub(s)
	g = guestFor()
	wrong := auth
	wrong.Password = "wrong-pass"
	if h.login(guestFor(), wrong) || !h.login(g, auth) || g.lobby.Nickname != "晚风 列车" {
		t.Fatal("relogin / nickname restore")
	}
	h.handleLobby(g, command{Type: "join"})
	if g.p == nil || g.p.Name != "晚风 列车" || g.p.Inventory.Task.Progress != 1 || g.p.Weapon != "bat" || g.p.Inventory.Coins != 100 {
		t.Fatal("relogin / restore")
	}
	if err := s.db.Close(); err != nil {
		t.Fatal(err)
	}
	visit(g.p, "warehouse")
	h.handle(g, command{Type: "economy", Target: "warehouse", Action: "put", Item: "bat"})
	if g.p.Weapon != "bat" || g.p.Inventory.ActiveWeapon != "bat" {
		t.Fatal("failed write changed inventory")
	}
}

func TestAccountLobby(t *testing.T) {
	s, err := openProfileStore(t.TempDir() + "/lobby.db")
	if err != nil {
		t.Fatal(err)
	}
	defer s.db.Close()
	h := newHub(s)
	login := func(username string, register bool) *guest {
		g := &guest{out: make(chan []byte, 32)}
		if !h.login(g, command{Type: "login", Username: username, Password: "test-pass", Name: "River", Register: register}) {
			t.Fatal("login", username)
		}
		<-g.out
		return g
	}
	a, b := login("first", true), login("second", true)
	h.handleLobby(a, command{Type: "join"})
	for _, m := range []command{
		{Type: "economy", Action: "buy", Target: "weaponShop", Item: "bat"},
		{Type: "rename", Name: "\u200b"}, {Type: "rename", Name: "1234567890123"},
		{Type: "rename", Name: "RIVER"}, {Type: "join"}, {Type: "join", Name: "   "},
	} {
		h.handleLobby(b, m)
		if b.p != nil || len(h.clients) != 1 || len(h.w.Players) != 1 || !bytes.Contains(<-b.out, []byte(`"Error"`)) {
			t.Fatalf("invalid action accepted: %+v", m)
		}
	}
	if inv, err := s.load("second"); err != nil || inv.Nickname != "River" || inv.Coins != 200 || len(inv.Weapons) != 0 {
		t.Fatal("failed action changed profile", err, inv)
	}
	h.remove(b)
	b = login("second", false)
	h.handleLobby(b, command{Type: "join", Username: "first", Name: "旅人"})
	if b.p == nil || b.p.Name != "旅人" || b.p.account != "second" || len(h.clients) != 2 {
		t.Fatal("failed to retry with a different nickname")
	}
	h.remove(b)
	b = login("second", false)
	if b.lobby.Nickname != "旅人" || a.p.Name != "River" {
		t.Fatal("save and join changed wrong account")
	}
	s.db.Close()
	h.handleLobby(b, command{Type: "join", Name: "未保存"})
	if b.p != nil || b.lobby.Nickname != "旅人" || !bytes.Contains(<-b.out, []byte(`"Error"`)) {
		t.Fatal("failed save changed the name or joined the game")
	}
}

func TestEconomyAuthority(t *testing.T) {
	w := fresh()
	p, _ := w.join("买家")
	inv := p.Inventory
	for id := range district.Facilities {
		visit(p, id)
		q := point{p.X, p.Z}
		if blocked(&q, radius, true) || w.vehicleContact(&q, radius, nil, false) || !w.facilityAt(p, id) {
			t.Errorf("unreachable entrance %s", id)
		}
	}
	visit(p, "taskNpc")
	if deal(w, p, "taskNpc", "accept", "") != "" || inv.Task.Kind == "" || deal(w, p, "taskNpc", "claim", "") == "" {
		t.Fatal("random job")
	}
	inv.Task = jobs[2]
	if w.apply(p, command{Type: "use", Target: "warehouse"}) == "" || inv.Task.Progress != 0 {
		t.Fatal("remote use")
	}
	visit(p, "warehouse")
	w.apply(p, command{Type: "use", Target: "warehouse"})
	visit(p, "taskNpc")
	if deal(w, p, "taskNpc", "claim", "") != "" || deal(w, p, "taskNpc", "claim", "") == "" || inv.Coins != 340 {
		t.Fatal("reward replay", inv)
	}
	visit(p, "weaponShop")
	if deal(w, p, "weaponShop", "buy", "motor-0") == "" || deal(w, p, "vehicleShop", "buy", "bike-0") == "" || deal(w, p, "weaponShop", "buy", "rocket") == "" {
		t.Fatal("shop restrictions")
	}
	if deal(w, p, "weaponShop", "buy", "bat") != "" || deal(w, p, "weaponShop", "buy", "bat") == "" || inv.Coins != 240 {
		t.Fatal("buy")
	}
	visit(p, "warehouse")
	if deal(w, p, "warehouse", "take", "bat") != "" || w.attack(p) != "" || p.swing == nil {
		t.Fatal("attack purchased")
	}
	p.swing = nil
	if deal(w, p, "warehouse", "put", "bat") != "" || w.ownedWeapon(p) != nil {
		t.Fatal("put")
	}
	for i, weapon := range w.Weapons {
		if weapon.ID == "bat" {
			p.X, p.Z = weapon.X, weapon.Z
			if w.takeWeapon(p, i) != "" {
				t.Fatal("pickup")
			}
			break
		}
	}
	visit(p, "weaponShop")
	if deal(w, p, "weaponShop", "sell", "bat") != "" || deal(w, p, "weaponShop", "sell", "bat") == "" || p.Weapon != "bat" || w.ownedWeapon(p) == nil || inv.Coins != 290 {
		t.Fatal("ground ownership mixed with purchases")
	}
}
func TestWarehouseFleet(t *testing.T) {
	w := fresh()
	p, _ := w.join("司机")
	peer, _ := w.join("同伴")
	p.Inventory.Coins = 100000
	n := w.physics.space.GetBodyCount()
	for _, item := range catalog() {
		if item.Shop != "vehicleShop" {
			continue
		}
		t.Run(item.ID, func(t *testing.T) {
			visit(peer, "warehouse")
			visit(p, item.Shop)
			if s := deal(w, p, item.Shop, "buy", item.ID); s != "" {
				t.Fatal(s)
			}
			visit(p, "warehouse")
			if s := deal(w, p, "warehouse", "take", item.ID); s != "" {
				t.Fatal(s)
			}
			if w.physics.space.GetBodyCount() != n+1 || deal(w, p, "warehouse", "take", item.ID) == "" {
				t.Fatal("spawn")
			}
			id, i := "cart", len(w.Fleet)
			if item.variant >= 0 {
				c := w.at(i)
				p.X, p.Z = c.X+c.spec().W/2+.48, c.Z
			} else {
				id, i = "bike", len(w.Bikes)-1
				b := w.Bikes[i]
				p.X, p.Z = b.X+.75, b.Z
			}
			peer.X, peer.Z = p.X, p.Z+.2
			p.Lock, peer.Lock = 0, 0
			if s := w.useVehicle(peer, id, i); s != "" {
				t.Fatal("guest could not take the driver's seat:", s)
			}
			if id == "cart" {
				c := w.at(i)
				if c.Seats[0] != peer.ID || c.Proprietor != p.ID {
					t.Fatal("guest driving changed ownership")
				}
				if s := w.useVehicle(p, id, i); s != "" || c.Seats[1] != p.ID {
					t.Fatal("owner could not ride as a passenger:", s)
				}
				p.Lock = 0
				if s := w.useVehicle(p, id, i); s != "" {
					t.Fatal("owner could not dismount:", s)
				}
			} else if b := &w.Bikes[i]; b.Owner != peer.ID || b.Proprietor != p.ID || w.useVehicle(p, id, i) == "" {
				t.Fatal("private bicycle did not retain its owner and single rider")
			}
			visit(p, "warehouse")
			if s := deal(w, p, "warehouse", "put", item.ID); s == "" || p.activeVehicle != item.ID {
				t.Fatal("recall should wait for a guest to dismount")
			}
			peer.Lock = 0
			if s := w.useVehicle(peer, id, i); s != "" {
				t.Fatal("guest could not dismount:", s)
			}
			if deal(w, p, "warehouse", "put", item.ID) != "" || w.physics.space.GetBodyCount() != n {
				t.Fatal("recall")
			}
		})
	}
	visit(peer, "warehouse")
	heavy := false
	for _, bay := range district.DeliveryBays {
		heavy = heavy || bay[2] >= 4.34
		if !w.bayClear(point{bay[0], bay[1]}, bay[2]) {
			t.Error("blocked bay", bay)
		}
	}
	if !heavy {
		t.Error("no full rotor bay")
	}
	if len(p.Inventory.Vehicles) != len(district.Fleet)+4 {
		t.Fatal("catalog coverage")
	}
	visit(peer, "warehouse")
	peer.Inventory.Vehicles = []string{"motor-0"}
	for _, driver := range []*player{p, peer} {
		if s := deal(w, driver, "warehouse", "take", "motor-0"); s != "" {
			t.Fatal(s)
		}
	}
	c := w.at(len(w.Fleet))
	w.leave(p)
	if c != w.at(len(w.Fleet)) || c.Proprietor != peer.ID {
		t.Fatal("wrong entity recalled")
	}
	w.leave(peer)
	if len(w.Fleet)+1 != len(district.Fleet) || w.physics.space.GetBodyCount() != n {
		t.Fatal("leaked body")
	}
}

func TestSharedPrivateVehicleReturnsAfterLastGuestLeaves(t *testing.T) {
	w := fresh()
	owner, _ := w.join("owner")
	driver, _ := w.join("driver")
	passenger, _ := w.join("passenger")
	item := marketItem{ID: "motor-0", variant: 0}
	if msg := w.dispatch(owner, item); msg != "" {
		t.Fatal(msg)
	}
	i := len(w.Fleet)
	c := w.at(i)
	for _, guest := range []*player{driver, passenger} {
		guest.X, guest.Z = c.X+c.spec().W/2+.48, c.Z
		if msg := w.useVehicle(guest, "cart", i); msg != "" {
			t.Fatal("guest could not use the private vehicle:", msg)
		}
	}
	if c.Seats[0] != driver.ID || c.Seats[1] != passenger.ID || c.Proprietor != owner.ID {
		t.Fatalf("unexpected driver, passenger or proprietor: %+v", c)
	}
	w.leave(owner)
	w.step()
	if w.car(driver.ID) != c || w.car(passenger.ID) != c {
		t.Fatal("owner departure reclaimed an occupied vehicle")
	}
	w.leave(driver)
	w.step()
	if w.car(passenger.ID) != c {
		t.Fatal("driver departure removed the vehicle while a passenger remained")
	}
	w.leave(passenger)
	w.step()
	if len(w.Fleet) >= i || len(w.physics.cars) != len(w.Fleet)+1 {
		t.Fatal("abandoned private vehicle was not returned to the warehouse")
	}
}
