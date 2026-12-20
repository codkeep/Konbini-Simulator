package main

import (
	"fmt"
	"math"
	"testing"
)

func TestFleet(t *testing.T) {
	w := fresh()
	var players [9]*player
	for i := range players {
		players[i], _ = w.join(fmt.Sprint(i))
	}
	if !w.cartClear(w.Cart) {
		t.Fatal("initial cart blocked")
	}
	for i := range w.Bikes {
		b, p := &w.Bikes[i], players[i]
		if !w.canRide(b, b.X, b.Z, b.Angle) {
			t.Fatal("bad parking", i)
		}
		p.X, p.Z = b.X+.56, b.Z
		if msg := w.apply(p, command{Type: "use", Target: "bike", Vehicle: i}); msg != "" || b.Owner != p.ID {
			t.Fatal("mount", i, msg)
		}
		p.Lock = 0
		if w.useVehicle(p, "bike", (i+1)%4) == "" {
			t.Fatal("double mount")
		}
	}
	c := &w.Cart
	for i, p := range players[4:] {
		p.X, p.Z = c.X-1, c.Z
		msg := w.use(p, "cart")
		if i == 4 {
			if msg == "" {
				t.Fatal("over capacity")
			}
			break
		}
		if msg != "" || c.Seats[i] != p.ID {
			t.Fatal("seat", i, msg)
		}
	}
	for _, p := range players[5:8] {
		w.apply(p, command{Type: "input", Keys: forward | left})
	}
	for n := 0; n < 40; n++ {
		w.step()
	}
	if c.Speed != 0 || c.Angle != 0 {
		t.Fatal("passenger steered")
	}
	start := w.Bikes
	driver := players[4]
	for _, p := range players[:5] {
		w.apply(p, command{Type: "input", Keys: forward})
	}
	for n := 0; n < 47; n++ {
		w.step()
	}
	for i, b := range w.Bikes {
		if b.Z <= start[i].Z+.1 || b.Spin == 0 || b.X != players[i].X {
			t.Fatal("bike did not move", i, b)
		}
	}
	if c.Z <= -.7 || c.Spin == 0 || w.use(players[6], "cart") == "" {
		t.Fatal("driving", *c)
	}
	for i, p := range players[4:8] {
		if math.Abs(p.Z-c.Z-[]float64{.295, .295, -.632, -.632}[i]) > 1e-7 {
			t.Fatal("stale passenger")
		}
	}
	if w.use(players[5], "horn") == "" || w.use(driver, "horn") != "" || w.Sounds[len(w.Sounds)-1].Kind != "horn" {
		t.Fatal("horn")
	}
	w.leave(driver)
	if c.Speed != 0 || c.Seats[0] != 0 || c.Seats[1] != players[5].ID {
		t.Fatal("driver left")
	}
	standby := players[8]
	standby.X, standby.Z = c.X-1, c.Z
	if w.use(standby, "cart") != "" || c.Seats[0] != standby.ID {
		t.Fatal("new driver")
	}
	for _, p := range players[5:8] {
		if w.use(p, "cart") != "" || c.seat(p.ID) >= 0 {
			t.Fatal("dismount", p)
		}
	}
	for i, p := range players[:4] {
		if w.useVehicle(p, "bike", i) != "" || w.mount(p.ID) != nil {
			t.Fatal("park", i)
		}
	}
	if w.useVehicle(standby, "bike", 99) == "" {
		t.Fatal("invalid bike")
	}
}

func TestCartCorner(t *testing.T) {
	w := fresh()
	p, _ := w.join("pilot")
	p.X, p.Z = 4.5, -.87
	if w.use(p, "cart") != "" {
		t.Fatal("driver")
	}
	drive := func(mask, steps int) {
		for i := 0; i < steps; i++ {
			w.apply(p, command{Type: "input", Keys: mask})
			w.step()
			if !w.cartClear(w.Cart) {
				t.Fatal("cart collision", w.Cart)
			}
		}
	}
	drive(forward, 191)
	drive(brake, 40)
	if w.Cart.Z < 4.6 {
		t.Fatal("street blocked", w.Cart)
	}
	drive(right, 117)
	drive(brake, 65)
	drive(forward, 300)
	if w.Cart.X > -.4 || w.Cart.X < -2.61 {
		t.Fatal("corner or bicycle collision", w.Cart)
	}
}
