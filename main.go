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

type guest struct {
	conn *websocket.Conn
	out  chan []byte
	p    *player
}
type hub struct {
	sync.Mutex
	w       *world
	clients map[*guest]bool
}

func newHub() *hub {
	return &hub{w: fresh(), clients: make(map[*guest]bool)}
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
	for range clock.C {
		h.Lock()
		w := h.w
		if len(h.clients) > 0 {
			w.step()
			w.step()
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
func (h *hub) remove(g *guest) {
	h.Lock()
	defer h.Unlock()
	if g.p != nil {
		delete(h.clients, g)
		h.w.leave(g.p)
		if len(h.clients) == 0 {
			h.w = fresh()
		}
	}
	close(g.out)
}
func (h *hub) handle(g *guest, m command) {
	h.Lock()
	defer h.Unlock()
	var notice string
	if g.p == nil {
		if m.Type != "join" {
			notice = "请先填写昵称"
		} else {
			g.p, notice = h.w.join(m.Name)
			if g.p != nil {
				h.clients[g] = true
				h.w.weaponsDirty = true
				data, _ := json.Marshal(map[string]int{"You": g.p.ID})
				g.send(data)
			}
		}
	} else {
		notice = h.w.apply(g.p, m)
	}
	if notice != "" {
		data, _ := json.Marshal(map[string]string{"Error": notice})
		g.send(data)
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
	defer c.Close()
	g := &guest{conn: c, out: make(chan []byte, 32)}
	defer h.remove(g)
	go g.write()
	c.SetReadLimit(1024)
	start := time.Now()
	c.SetReadDeadline(start.Add(12 * time.Second))
	c.SetPongHandler(func(string) error {
		if g.p != nil {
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
		if tokens < 0 || g.p == nil && now.Sub(start) > 12*time.Second {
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
		case "/ws":
			h.socket(w, r)
		case "/":
			hdr.Set("Content-Security-Policy", "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; form-action 'none'")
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
	h := newHub()
	go h.tick()
	srv := http.Server{Addr: *addr, Handler: h.handler(), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second, WriteTimeout: 20 * time.Second, IdleTimeout: 45 * time.Second, MaxHeaderBytes: 16384}
	log.Printf("Tsukimi Online: http://%s/", *addr)
	log.Fatal(srv.ListenAndServe())
}
