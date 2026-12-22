package main

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/hex"
	"time"
)

const reconnectWindow = time.Minute

func newResumeKey() string {
	var key [32]byte
	if _, err := rand.Read(key[:]); err != nil {
		panic(err)
	}
	return hex.EncodeToString(key[:])
}

// The original TCP connection may still appear live after a network change.
// Transfer its player under the world lock; stale reads and closes cannot
// affect the replacement. Only the private join response carries the key.
func (h *hub) resume(g *guest, m command) bool {
	h.Lock()
	defer h.Unlock()
	old := h.sessions[m.Username]
	if old == nil || old.p == nil || old.resumeKey == "" ||
		subtle.ConstantTimeCompare([]byte(old.resumeKey), []byte(m.Resume)) != 1 ||
		!old.until.IsZero() && !time.Now().Before(old.until) {
		g.fail("重连已过期，请重新登录")
		return false
	}
	if old.until.IsZero() {
		delete(h.clients, old)
		if old.conn != nil {
			old.conn.Close()
		}
	} else {
		h.unpark(old)
	}
	g.account, g.p, g.saved = old.account, old.p, old.saved
	g.p.keys, g.p.stick, g.p.aim = 0, nil, nil
	h.sessions[g.account] = g
	h.enter(g)
	return true
}

func (h *hub) enter(g *guest) {
	g.resumeKey = newResumeKey()
	h.clients[g] = true
	h.w.weaponsDirty = true
	g.profile("", true)
}

func (h *hub) remove(g *guest) {
	h.Lock()
	defer h.Unlock()
	defer close(g.out)
	if h.sessions[g.account] != g {
		return
	}
	if g.p == nil {
		delete(h.sessions, g.account)
		return
	}
	delete(h.clients, g)
	if g.quit {
		h.release(g)
		return
	}
	h.save(g)
	g.until = time.Now().Add(reconnectWindow)
	p := g.p
	p.keys, p.stick, p.aim, p.vx, p.vz = brake, nil, nil, 0, 0
	p.swing, p.Attack = nil, 0
	// Keep seats, held items and the physics body, but don't let an offline
	// player be farmed for kills or lose their equipment to a zombie.
	g.previousGuard = p.GuardUntil
	if p.DownUntil > h.w.Tick {
		g.previousGuard = p.DownUntil + 200
	}
	p.GuardUntil = h.w.Tick + int64(reconnectWindow/(10*time.Millisecond)) + 100
	h.parked[g] = true
}

func (h *hub) unpark(g *guest) {
	delete(h.parked, g)
	if g.previousGuard > h.w.Tick {
		g.p.GuardUntil = g.previousGuard
	} else {
		g.p.GuardUntil = 0
	}
}

func (h *hub) release(g *guest) {
	h.save(g)
	delete(h.parked, g)
	delete(h.sessions, g.account)
	h.w.leave(g.p)
	if len(h.w.Players) == 0 {
		h.resetWorld()
	}
}

// Wall clock, not world ticks: an empty room pauses while waiting for a player.
func (h *hub) expire(now time.Time) {
	for g := range h.parked {
		if !now.Before(g.until) {
			h.release(g)
		} else if g.p.saveDirty {
			g.p.saveDirty = false
			h.save(g)
		}
	}
}
