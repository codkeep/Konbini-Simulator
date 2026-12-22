package main

import (
	"fmt"
	"math"
	"testing"
)

func TestConvenienceFleetBudget(t *testing.T) {
	want := []string{"tour", "tour", "coach6", "coach8", "helicopter", "quadrotor"}
	if len(district.Fleet) != len(want) {
		t.Fatalf("fleet size = %d, want %d", len(district.Fleet), len(want))
	}
	for i, model := range want {
		if district.Fleet[i].Model != model {
			t.Fatalf("fleet[%d] = %q, want %q", i, district.Fleet[i].Model, model)
		}
	}
}

func TestTouchInput(t *testing.T) {
	w := fresh()
	p, _ := w.join("touch")
	input := func(x, y float64) { w.apply(p, command{Type: "input", Stick: &stickInput{x, y}}) }
	tick := func(n int) {
		for i := 0; i < n; i++ {
			w.step()
		}
	}
	input(2, 0)
	tick(5)
	if p.stick != nil {
		t.Fatal("unbounded input")
	}
	input(.5, 0)
	tick(40)
	if math.Abs(p.vx-1.0495) > .01 || p.vz != 0 {
		t.Fatal("walking speed", p.vx, p.vz)
	}
	input(1, 1)
	tick(40)
	if math.Hypot(p.vx, p.vz) > 2.1 {
		t.Fatal("diagonal boost")
	}
	tick(60)
	if p.stick != nil || math.Hypot(p.vx, p.vz) > .001 {
		t.Fatal("input timeout")
	}
	p.X, p.Z = 4.5, -.87
	if msg := w.use(p, "cart"); msg != "" {
		t.Fatal(msg)
	}
	input(-.25, -.25)
	tick(50)
	if w.Cart.Steer < .23 || math.Abs(w.Cart.Speed-4.35*.25) > .001 {
		t.Fatal("cart axes", w.Cart)
	}
	w.apply(p, command{Type: "input", Keys: brake})
	tick(15)
	if w.Cart.Speed != 0 || p.stick != nil {
		t.Fatal("braking")
	}
	w.leave(p)
	p, _ = w.join("bike")
	p.X, p.Z = 1.22, 2.2
	if msg := w.use(p, "bike"); msg != "" {
		t.Fatal(msg)
	}
	input(.22, -.33)
	tick(50)
	if w.Bikes[0].Steer > -.2 || math.Abs(w.Bikes[0].Speed-3.55*.33) > .001 {
		t.Fatal("bike axes", w.Bikes[0])
	}
	w.apply(p, command{Type: "input"})
	tick(50)
	if w.Bikes[0].Speed != 0 {
		t.Fatal("stick release")
	}
}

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
	start := append([]bicycle(nil), w.Bikes...)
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

func TestDrivenVehiclesDoNotOverlapStaticGeometry(t *testing.T) {
	for vehicle := 0; vehicle < len(district.Fleet); vehicle++ {
		w := fresh()
		p := &player{ID: 1}
		w.Players = append(w.Players, p)
		c := w.at(vehicle)
		c.Seats[0] = p.ID
		for tick := 0; tick < 4000; tick++ {
			keys := forward
			if tick%17 == 0 {
				keys |= left
			} else if tick%29 == 0 {
				keys |= right
			}
			if tick%41 == 0 {
				keys |= brake
			}
			p.keys = keys
			w.simulate()
			body := box{c.X, c.Z, c.spec().W, c.spec().D, c.Angle}
			for index, wall := range walls {
				if bodiesOverlap(body, wall) {
					q, v := w.physics.cars[vehicle].GetPosition(), w.physics.cars[vehicle].GetLinearVelocity()
					t.Fatalf(`vehicle %d overlaps wall %d at tick %d: x=%.3f z=%.3f angle=%.3f bodyAngle=%.3f speed=%.3f deck=%d ground=%.3f body=(%.3f,%.3f) velocity=(%.3f,%.3f) contacts=%d wall=%+v`, vehicle, index, tick, c.X, c.Z, c.Angle, w.physics.cars[vehicle].GetAngle(), c.Speed, c.Deck, c.Ground, q.X, q.Y, v.X, v.Y, w.physics.space.GetContactCount(), wall)
				}
			}
		}
	}
}

func TestDrivenVehicleDoesNotOverlapWalkingPlayer(t *testing.T) {
	w := fresh()
	driver, _ := w.join(`driver`)
	blocker, _ := w.join(`blocker`)
	c := w.at(0)
	c.Seats[0] = driver.ID
	blocker.X, blocker.Z = c.X, c.Z+2
	driver.keys = forward
	for tick := 0; tick < 180; tick++ {
		w.simulate()
		body := box{c.X, c.Z, c.spec().W, c.spec().D, c.Angle}
		probe := point{blocker.X, blocker.Z}
		if body.push(&probe, radius) {
			t.Fatalf(`vehicle overlaps a walking player at tick %d`, tick)
		}
	}
}
