package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"math"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/gorilla/websocket"
)

func TestSprintInput(t *testing.T) {
	for _, tc := range []struct {
		name  string
		keys  int
		stick *stickInput
		scale float64
	}{
		{name: "keyboard diagonal", keys: forward | right, scale: 1},
		{name: "touch joystick diagonal", stick: &stickInput{X: .3, Y: -.4}, scale: .5},
	} {
		t.Run(tc.name, func(t *testing.T) {
			w := fresh()
			p, _ := w.join("runner")
			p.X, p.Z = doorX, 4.18
			speed := func(keys int, stick *stickInput) float64 {
				w.apply(p, command{Type: "input", Keys: keys, Stick: stick})
				for i := 0; i < 35; i++ {
					w.step()
				}
				return math.Hypot(p.vx, p.vz)
			}
			if got := speed(sprint, nil); got != 0 || p.X != doorX || p.Z != 4.18 {
				t.Fatalf("sprint without a direction moved the player (speed %.3f)", got)
			}
			walk := 2.099 * tc.scale
			if got := speed(tc.keys|sprint, tc.stick); math.Abs(got-walk*1.8) > .01 {
				t.Fatalf("sprint speed = %.3f, want %.3f", got, walk*1.8)
			}
			if got := speed(tc.keys, tc.stick); math.Abs(got-walk) > .01 {
				t.Fatalf("speed after releasing sprint = %.3f, want %.3f", got, walk)
			}
			if got := speed(sprint, nil); got > .001 {
				t.Fatalf("sprint kept moving after releasing the direction (speed %.3f)", got)
			}
		})
	}
}

func TestRoom(t *testing.T) {
	w := fresh()
	a, _ := w.join("小雨")
	b, _ := w.join("晚风")
	for _, name := range []string{"\t ", "小雨 ", "\u200b", "1234567890123"} {
		if _, err := w.join(name); err == "" {
			t.Fatal("invalid name accepted", name)
		}
	}
	if w.use(a, "bike") == "" {
		t.Fatal("remote pickup")
	}
	a.X, a.Z = 1.2, 2.3
	b.X, b.Z = 1.5, 2.3
	if w.use(a, "bike") != "" || w.use(b, "bike") == "" || w.Bikes[0].Owner != a.ID {
		t.Fatal("bike must be exclusive")
	}
	w.apply(a, command{Type: "input", Keys: forward})
	for i := 0; i < 140; i++ {
		w.step()
	}
	if w.Bikes[0].Speed != 0 || w.Bikes[0].Z <= 1.4 || a.Z != w.Bikes[0].Z {
		t.Fatal("input timeout or bike position")
	}
	parked := w.Bikes[0].Z
	w.leave(a)
	if w.Bikes[0].Owner != 0 || w.Bikes[0].Z != parked {
		t.Fatal("bike not parked on disconnect")
	}
	a, _ = w.join("小雨")
	a.X, a.Z = doorX, 1.55
	b.X, b.Z = doorX, 1.15
	if w.use(a, "door") != "" {
		t.Fatal("open")
	}
	for i := 0; i < 60; i++ {
		w.step()
	}
	b.Z = doorZ
	if w.use(a, "door") == "" || !w.Open {
		t.Fatal("door closed on another player")
	}
	b.Z = 1.44
	w.use(a, "door")
	for i := 0; i < 60; i++ {
		w.step()
	}
	for i := 0; i < 120; i++ {
		w.apply(a, command{Type: "input", Keys: forward})
		w.step()
	}
	if a.Z < doorZ+.29 {
		t.Fatal("walked through glass")
	}
	a.X, a.Z = -2.72, 1.51
	b.X, b.Z = -2.79, 1.5
	if w.use(a, "umbrella") != "" || w.use(b, "umbrella") == "" {
		t.Fatal("umbrella not exclusive")
	}
	w.leave(a)
	if w.Umbrella != 0 {
		t.Fatal("umbrella orphaned")
	}
	b.X, b.Z = -5.1, 1.8
	w.use(b, "machine")
	for i := 0; i < 60; i++ {
		w.step()
	}
	if !w.Ready {
		t.Fatal("vend")
	}
	w.use(b, "machine")
	if !b.Can || w.Ready {
		t.Fatal("take")
	}
	b.X, b.Z = -3.8, -2
	for i := 0; i < 30; i++ {
		w.step()
	}
	w.use(b, "rack")
	if !b.Basket {
		t.Fatal("shelf")
	}
	b.X, b.Z = -1.4, -2
	for i := 0; i < 30; i++ {
		w.step()
	}
	w.use(b, "till")
	if !b.Paid || b.Basket {
		t.Fatal("checkout")
	}
	w.apply(b, command{Type: "chat", Text: "你好"})
	for i := 0; i < 651; i++ {
		w.step()
	}
	if b.Chat != "" {
		t.Fatal("chat did not expire")
	}
}

func TestChatTimestampUsesUnixMilliseconds(t *testing.T) {
	w := fresh()
	p, _ := w.join("clock")
	before := time.Now().UnixMilli()
	if err := w.apply(p, command{Type: "chat", Text: "时间测试"}); err != "" {
		t.Fatal("chat rejected:", err)
	}
	after := time.Now().UnixMilli()
	if len(w.ChatHistory) != 1 {
		t.Fatalf("chat history length = %d, want 1", len(w.ChatHistory))
	}
	stamp := w.ChatHistory[0].Time
	if stamp < before-1000 || stamp > after+1000 {
		t.Fatalf("chat timestamp = %d, want Unix milliseconds near [%d, %d]", stamp, before, after)
	}
	data, err := json.Marshal(w.ChatHistory[0])
	if err != nil {
		t.Fatal(err)
	}
	if bytes.Contains(data, []byte(`"Time":"`)) {
		t.Fatalf("chat timestamp should be numeric JSON: %s", data)
	}
}

func TestGameEndpoint(t *testing.T) {
	origin := strings.TrimSuffix(os.Getenv("TSUKIMI_TEST_URL"), "/")
	if origin == "" {
		store, err := openProfileStore(t.TempDir() + "/game.db")
		if err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() { store.db.Close() })
		h := newHub(store)
		server := httptest.NewServer(h.handler())
		defer server.Close()
		origin = server.URL
		done := make(chan struct{})
		defer close(done)
		go func() {
			clock := time.NewTicker(20 * time.Millisecond)
			defer clock.Stop()
			for {
				select {
				case <-done:
					return
				case <-clock.C:
					h.Lock()
					h.w.step()
					h.w.step()
					data, _ := json.Marshal(h.w)
					for g := range h.clients {
						g.send(data)
					}
					h.Unlock()
				}
			}
		}()
	}
	// A failed join must deliver its error before the writer closes the socket.
	unauth, _, err := websocket.DefaultDialer.Dial("ws"+origin[4:]+"/ws", http.Header{"Origin": {origin}})
	if err != nil {
		t.Fatal(err)
	}
	defer unauth.Close()
	unauth.SetReadDeadline(time.Now().Add(12 * time.Second))
	if err := unauth.WriteJSON(command{Type: "join", Name: "visitor"}); err != nil {
		t.Fatal(err)
	}
	var rejection struct {
		Error string
		You   int
	}
	if err := unauth.ReadJSON(&rejection); err != nil || rejection.Error == "" || rejection.You != 0 {
		t.Fatal("anonymous join", err, rejection)
	}
	connect := func(name string) *websocket.Conn {
		dial := websocket.Dialer{HandshakeTimeout: 12 * time.Second, Proxy: http.ProxyFromEnvironment}
		c, res, err := dial.Dial("ws"+origin[4:]+"/ws", http.Header{"Origin": {origin}})
		if err != nil {
			if res != nil {
				t.Log(res.Status)
			}
			t.Fatal(err)
		}
		t.Cleanup(func() { c.Close() })
		c.SetReadDeadline(time.Now().Add(16 * time.Second))
		username := fmt.Sprintf("test%d", time.Now().UnixNano())
		if err := c.WriteJSON(command{Type: "login", Name: name, Username: username, Password: "test-pass-123", Register: true}); err != nil {
			t.Fatal(err)
		}
		var lobby struct {
			Account struct {
				Username, Nickname       string
				Coins, Weapons, Vehicles int
			}
			You                          int
			Players, Inventory, Password json.RawMessage
		}
		if err := c.ReadJSON(&lobby); err != nil || lobby.You != 0 || lobby.Players != nil || lobby.Inventory != nil || lobby.Password != nil ||
			lobby.Account.Username != username || lobby.Account.Nickname != name || lobby.Account.Coins != 200 || lobby.Account.Weapons != 0 || lobby.Account.Vehicles != 0 {
			t.Fatal("account screen", err, lobby)
		}
		if err := c.WriteJSON(command{Type: "join"}); err != nil {
			t.Fatal(err)
		}
		var msg struct {
			You           int
			Error         string
			SafeZoneEdges [][4]float64
		}
		if err := c.ReadJSON(&msg); err != nil || msg.You == 0 || len(msg.SafeZoneEdges) != len(safeZoneEdges) {
			t.Fatalf("join: %v %s", err, msg.Error)
		}
		t.Log("joined", msg.You)
		return c
	}
	read := func(c *websocket.Conn) (world, []byte) {
		_, data, err := c.ReadMessage()
		if err != nil {
			t.Fatal(err)
		}
		var w world
		if err = json.Unmarshal(data, &w); err != nil {
			t.Fatal(err)
		}
		return w, data
	}
	a := connect("蓝星测试")
	if err := a.WriteJSON(command{Type: "chat", Text: "雨夜见"}); err != nil {
		t.Fatal(err)
	}
	b := connect("绿叶测试")
	wb, db := read(b)
	if len(wb.Players) != 2 || wb.Players[0].Chat != "雨夜见" {
		t.Fatal("late join missing existing chat")
	}
	if err := b.WriteJSON(command{Type: "chat", Text: "收到"}); err != nil {
		t.Fatal(err)
	}
	if err := b.WriteJSON(command{Type: "input", Keys: forward}); err != nil {
		t.Fatal(err)
	}
	frames := 0
	for {
		wa, da := read(a)
		if wa.Tick < wb.Tick {
			continue
		}
		if wa.Tick != wb.Tick || !bytes.Equal(da, db) {
			t.Fatal("snapshot mismatch")
		}
		frames++
		if frames >= 20 && wa.Players[1].Chat == "收到" && math.Abs(wa.Players[1].Z-4.18) > .1 {
			break
		}
		wb, db = read(b)
	}
	t.Log("matched snapshots, late join, chat and movement:", frames)
}

func TestCorrespondingSource(t *testing.T) {
	const download = "https://downloads.example.org/source/current.tar.gz"
	h := (&hub{sourceURL: download}).handler()
	for _, method := range []string{http.MethodGet, http.MethodHead} {
		res := httptest.NewRecorder()
		h.ServeHTTP(res, httptest.NewRequest(method, "/source", nil))
		if res.Code != http.StatusTemporaryRedirect || res.Header().Get("Location") != download {
			t.Fatalf("%s /source: got %d, location %q", method, res.Code, res.Header().Get("Location"))
		}
	}

	res := httptest.NewRecorder()
	h.ServeHTTP(res, httptest.NewRequest(http.MethodGet, "/", nil))
	if res.Code != http.StatusOK || strings.Contains(res.Body.String(), `href="/source"`) {
		t.Fatal("expected no separate source download button in the game UI")
	}
	if strings.Count(res.Body.String(), `href="https://github.com/codkeep/Konbini-Simulator"`) != 2 {
		t.Fatal("expected the GitHub repository link under both version labels")
	}
	if !strings.Contains(res.Header().Get("Content-Security-Policy"), "connect-src 'self' https://api.github.com;") {
		t.Fatal("GitHub release API blocked by the game's content security policy")
	}

	res = httptest.NewRecorder()
	(&hub{}).handler().ServeHTTP(res, httptest.NewRequest(http.MethodGet, "/source", nil))
	if res.Code != http.StatusServiceUnavailable || !strings.Contains(res.Body.String(), "TSUKIMI_SOURCE_URL") {
		t.Fatalf("/source without configuration: got %d, body %q", res.Code, res.Body.String())
	}
}
