package main

import "testing"

func TestAircraftTakesOffWithAscend(t *testing.T) {
	w := fresh()
	p, _ := w.join("pilot")
	c := w.at(4)
	c.Seats[0] = p.ID
	c.place(p, 0)
	p.Lock = 0
	p.keys = ascend
	p.lastInput = w.Tick + 1000
	for i := 0; i != 160; i++ {
		w.step()
	}
	if c.Alt == 0 {
		t.Fatal(c)
	}
}
