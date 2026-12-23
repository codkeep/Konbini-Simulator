package main

import (
	"bytes"
	"compress/gzip"
	_ "embed"
	"encoding/json"
	"flag"
	"log"
	"net/http"
	"net/url"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

//go:embed index.html
var page []byte

var version = "dev"
var releaseSourceURL string // Set from the exact Git revision by release builds.

type guest struct {
	conn          *websocket.Conn
	out           chan []byte
	account       string
	lobby         *playerInventory
	p             *player
	saved         []byte
	resumeKey     string
	until         time.Time
	previousGuard int64
	quit          bool
}
type hub struct {
	sync.Mutex
	w         *world
	clients   map[*guest]bool   // Only players who have entered receive the world.
	sessions  map[string]*guest // One writer per profile, including the account screen.
	parked    map[*guest]bool
	store     *profileStore
	sourceURL string
}

func newHub(store *profileStore) *hub {
	h := &hub{clients: make(map[*guest]bool), sessions: make(map[string]*guest), parked: make(map[*guest]bool), store: store}
	h.resetWorld()
	return h
}
func (h *hub) resetWorld() {
	h.w = fresh()
	h.w.standings = &h.store.standings
	h.w.Podium = h.w.standings.podium()
}
func (g *guest) send(data []byte) {
	select {
	case g.out <- data:
	default:
		g.conn.Close()
	}
}
func (g *guest) write() {
	ping := time.NewTicker(8 * time.Second)
	defer ping.Stop()
	defer g.conn.Close()
	for {
		var data []byte
		var ok bool
		kind := websocket.TextMessage
		select {
		case data, ok = <-g.out:
			if !ok {
				return
			}
		case <-ping.C:
			kind = websocket.PingMessage
		}
		g.conn.SetWriteDeadline(time.Now().Add(4 * time.Second))
		if g.conn.WriteMessage(kind, data) != nil {
			return
		}
	}
}
func (h *hub) tick() {
	clock := time.NewTicker(20 * time.Millisecond)
	defer clock.Stop()
	for now := range clock.C {
		h.Lock()
		h.expire(now)
		w := h.w
		if len(h.clients) > 0 {
			w.step()
			w.step()
			for g := range h.clients {
				if w.Tick%100 == 0 || g.p.saveDirty {
					g.p.saveDirty = false
					if changed, err := h.save(g); err != nil {
						g.fail("自动存档失败，将在下次重试")
					} else if changed {
						g.profile("", false)
					}
				}
			}
			if w.Tick%4 == 0 {
				// The reliable socket only needs the ground inventory on join or change.
				frame := struct {
					*world
					Weapons []groundWeapon `json:",omitempty"`
				}{world: w}
				if w.weaponsDirty {
					frame.Weapons = w.Weapons
				}
				data, err := json.Marshal(frame)
				if err == nil {
					w.weaponsDirty = false
					for g := range h.clients {
						g.send(data)
					}
				}
				w.Sounds = nil
			}
		}
		h.Unlock()
	}
}
func (g *guest) fail(notice string) {
	data, _ := json.Marshal(map[string]string{"Error": notice})
	g.send(data)
}
func (g *guest) profile(open string, joining bool) {
	inv := *g.p.Inventory
	inv.Checkpoint = nil
	msg := map[string]any{"Inventory": &inv, "ActiveVehicle": g.p.activeVehicle, "OpenFacility": open}
	if joining {
		msg["You"] = g.p.ID
		msg["Resume"] = g.resumeKey
		msg["Version"] = version
		msg["Catalog"] = catalog()
		msg["SafeZoneEdges"] = safeZoneEdges
	}
	data, _ := json.Marshal(msg)
	g.send(data)
}
func (h *hub) save(g *guest) (bool, error) {
	inv := g.p.Inventory
	inv.Prizes, inv.Baskets, inv.Toys = g.p.Prizes, g.p.Baskets, g.p.Toys
	snapshot := *inv
	snapshot.Checkpoint = h.w.checkpoint(g.p)
	data := encodeProfile(&snapshot)
	if bytes.Equal(data, g.saved) {
		return false, nil
	}
	if err := h.store.save(g.p.account, data); err != nil {
		log.Print("profile save: ", err)
		return false, err
	}
	// Movement alone should not interrupt a pending shop transaction with
	// an unsolicited inventory response.
	notify := !bytes.Equal(encodeProfile(inv), g.saved)
	inv.Checkpoint, g.saved = snapshot.Checkpoint, data
	return notify, nil
}
func (g *guest) showAccount() {
	inv := g.lobby
	data, _ := json.Marshal(map[string]any{"Account": map[string]any{
		"Username": g.account, "Nickname": inv.Nickname, "Coins": inv.Coins,
		"Weapons": len(inv.Weapons), "Vehicles": len(inv.Vehicles),
	}})
	g.send(data)
}

func (h *hub) login(g *guest, m command) bool {
	if m.Type == "resume" {
		return h.resume(g, m)
	}
	if m.Type != "login" {
		g.fail("请先登录")
		return false
	}
	account, notice := h.store.authenticate(m)
	if notice != "" {
		g.fail(notice)
		return false
	}
	h.Lock()
	defer h.Unlock()
	if old := h.sessions[account]; old != nil {
		if old.until.IsZero() {
			g.fail("这个账号已经在线")
			return false
		}
		// A fresh password login deliberately replaces an abandoned session.
		h.release(old)
	}
	inv, err := h.store.load(account)
	if err != nil {
		log.Print("profile load: ", err)
		g.fail("无法读取个人存档")
		return false
	}
	if inv.Nickname == "" {
		// Profiles created before nickname persistence need a stable one-time migration.
		inv.Nickname = fallbackNickname(account)
		if err := h.store.save(account, encodeProfile(inv)); err != nil {
			log.Print("nickname migration: ", err)
			g.fail("无法保存个人存档")
			return false
		}
	}
	g.account, g.lobby = account, inv
	h.sessions[account] = g
	g.showAccount()
	return true
}

func (h *hub) handleLobby(g *guest, m command) {
	h.Lock()
	defer h.Unlock()
	if g.lobby == nil || (m.Type != "rename" && m.Type != "join") {
		g.fail("请先进入游戏")
		return
	}
	inv := g.lobby
	if m.Type == "rename" || m.Name != "" {
		name := clean(m.Name, 12)
		if notice := h.w.checkName(name); notice != "" {
			g.fail(notice)
			return
		}
		if name != inv.Nickname {
			updated := *inv
			updated.Nickname = name
			if err := h.store.save(g.account, encodeProfile(&updated)); err != nil {
				log.Print("nickname save: ", err)
				g.fail("昵称保存失败，请重试")
				return
			}
			inv.Nickname = name
			if row := h.store.standings.accounts[g.account]; row != nil {
				row.Name = name
			}
		}
		if m.Type == "rename" {
			g.showAccount()
			return
		}
	}
	if inv.FirstJoin == 0 {
		if notice := h.w.checkName(inv.Nickname); notice != "" {
			g.fail(notice)
			return
		}
		inv.FirstJoin = h.store.standings.next + 1
		if err := h.store.save(g.account, encodeProfile(inv)); err != nil {
			inv.FirstJoin = 0
			g.fail("无法保存个人存档")
			return
		}
	}
	p, notice := h.w.joinWithProfile(inv.Nickname, g.account, inv)
	if p == nil {
		g.fail(notice)
		return
	}
	g.p, g.lobby = p, nil
	g.saved = encodeProfile(inv)
	h.enter(g)
}
func (h *hub) handle(g *guest, m command) {
	h.Lock()
	defer h.Unlock()
	if !h.clients[g] {
		return
	}
	_, facility := district.Facilities[m.Target]
	opening := m.Type == "use" && facility
	if m.Type == "economy" {
		// Roll back the personal transaction if the durable write fails.
		before := encodeProfile(g.p.Inventory)
		held, aim := g.p.Weapon, g.p.aim
		if notice := h.w.apply(g.p, m); notice != "" {
			g.fail(notice)
			return
		}
		if !bytes.Equal(before, encodeProfile(g.p.Inventory)) {
			if _, err := h.save(g); err != nil {
				json.Unmarshal(before, g.p.Inventory)
				g.p.Weapon, g.p.aim = held, aim
				g.fail("保存失败，交易未生效")
				return
			}
		}
		g.profile("", false)
		return
	}
	if notice := h.w.apply(g.p, m); notice != "" {
		g.fail(notice)
		return
	}
	if m.Type == "use" || m.Type == "drop" {
		g.p.saveDirty = true
	}
	if opening && h.w.facilityAt(g.p, m.Target) {
		g.profile(m.Target, false)
	}
}

var upgrader = websocket.Upgrader{HandshakeTimeout: 5 * time.Second, CheckOrigin: func(r *http.Request) bool {
	origin, err := url.Parse(r.Header.Get("Origin"))
	return err == nil && (origin.Scheme == "https" || origin.Scheme == "http") && strings.EqualFold(origin.Host, r.Host)
}}

func (h *hub) socket(rw http.ResponseWriter, r *http.Request) {
	c, err := upgrader.Upgrade(rw, r, nil)
	if err != nil {
		return
	}
	// The writer owns Close: let it drain the final login error before disconnecting.
	g := &guest{conn: c, out: make(chan []byte, 32)}
	defer h.remove(g)
	go g.write()
	c.SetReadLimit(1024)
	start := time.Now()
	c.SetReadDeadline(start.Add(12 * time.Second))
	c.SetPongHandler(func(string) error {
		if g.account != "" {
			return c.SetReadDeadline(time.Now().Add(23 * time.Second))
		}
		return nil
	})
	last, tokens := start, 60.
	for {
		var m command
		if err := c.ReadJSON(&m); err != nil {
			return
		}
		now := time.Now()
		tokens = clamp(tokens+now.Sub(last).Seconds()*55, 0, 60) - 1
		last = now
		if tokens < 0 {
			return
		}
		if g.account == "" {
			if !h.login(g, m) {
				return
			}
			c.SetReadDeadline(time.Now().Add(23 * time.Second))
			continue
		}
		if g.p == nil {
			h.handleLobby(g, m)
			continue
		}
		if m.Type == "leave" {
			g.quit = true
			return
		}
		// A probe uses the same socket and write queue as snapshots, but
		// doesn't need the world lock or a simulation tick to reply.
		if m.Type == "ping" && g.p != nil {
			data, _ := json.Marshal(map[string]int64{"Pong": m.Tick})
			g.send(data)
			continue
		}
		h.handle(g, m)
	}
}
func (h *hub) handler() http.Handler {
	var buf bytes.Buffer
	zw := gzip.NewWriter(&buf)
	zw.Write(page)
	zw.Close()
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		hdr := w.Header()
		hdr.Set("Cache-Control", "no-store, no-transform")
		hdr.Set("X-Content-Type-Options", "nosniff")
		hdr.Set("Referrer-Policy", "no-referrer")
		hdr.Set("X-Frame-Options", "DENY")
		if r.Method != "GET" && r.Method != "HEAD" {
			http.Error(w, "Method not allowed", 405)
			return
		}
		switch r.URL.Path {
		case "/healthz":
			hdr.Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(map[string]string{"status": "ok", "version": version})
		case "/source":
			if h.sourceURL == "" {
				http.Error(w, "对应源码地址待配置。 / The server operator can configure a Corresponding Source download using TSUKIMI_SOURCE_URL.", http.StatusServiceUnavailable)
				return
			}
			http.Redirect(w, r, h.sourceURL, http.StatusTemporaryRedirect)
		case "/ws":
			h.socket(w, r)
		case "/":
			hdr.Set("Content-Security-Policy", "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline'; img-src data:; connect-src 'self' https://api.github.com; form-action 'none'")
			hdr.Set("Content-Type", "text/html; charset=utf-8")
			hdr.Set("Vary", "Accept-Encoding")
			if strings.Contains(r.Header.Get("Accept-Encoding"), "gzip") {
				hdr.Set("Content-Encoding", "gzip")
				w.Write(buf.Bytes())
			} else {
				w.Write(page)
			}
		default:
			http.NotFound(w, r)
		}
	})
}

func main() {
	addr := flag.String("listen", "127.0.0.1:18274", "game HTTP and WS address")
	dbPath := flag.String("db", "tsukimi.db", "bbolt profile database path")
	check := flag.Bool("healthcheck", false, "check local container readiness")
	flag.Parse()
	if *check {
		client := &http.Client{Timeout: 2 * time.Second, Transport: &http.Transport{}}
		res, err := client.Get("http://127.0.0.1:8080/healthz")
		if err != nil || res.StatusCode != http.StatusOK {
			os.Exit(1)
		}
		res.Body.Close()
		return
	}
	store, err := openProfileStore(*dbPath)
	if err != nil {
		log.Fatal(err)
	}
	defer store.db.Close()
	h := newHub(store)
	h.sourceURL = strings.TrimSpace(os.Getenv("TSUKIMI_SOURCE_URL"))
	if h.sourceURL == "" {
		h.sourceURL = releaseSourceURL
	}
	if h.sourceURL != "" {
		source, err := url.Parse(h.sourceURL)
		if err != nil || (source.Scheme != "https" && source.Scheme != "http") || source.Hostname() == "" || source.User != nil {
			log.Fatal("TSUKIMI_SOURCE_URL must be a public HTTP(S) download URL without credentials")
		}
	}
	go h.tick()
	srv := http.Server{Addr: *addr, Handler: h.handler(), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second, WriteTimeout: 20 * time.Second, IdleTimeout: 45 * time.Second, MaxHeaderBytes: 16384}
	log.Printf("Tsukimi Online: http://%s/", *addr)
	log.Fatal(srv.ListenAndServe())
}
