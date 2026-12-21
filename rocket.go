package main

import (
	"math"
	"sync"

	b2 "github.com/ByteArena/box2d"
)

const rocketRadius = .083

// The room steps Box2D in X/Z before combat. A rocket's sensor is resolved by
// a swept volume with height, never by a second, height-blind contact impulse.
func (w *world) launchRocket(b *projectile, shooter *player) {
	d := b2.MakeB2BodyDef()
	d.Type = b2.B2BodyType.B2_dynamicBody
	d.Position = vec(b.X, b.Z)
	d.Bullet, d.AllowSleep, d.FixedRotation = true, false, true
	b.body = w.physics.space.CreateBody(&d)
	circle := b2.MakeB2CircleShape()
	circle.M_radius = rocketRadius
	f := b2.MakeB2FixtureDef()
	f.Shape, f.Density, f.IsSensor = &circle, 1.0, true
	f.Filter.MaskBits = 0
	b.body.CreateFixtureFromDef(&f)
	b.body.SetLinearVelocity(vec(b.VX, b.VZ))
	if b.carrier == nil {
		shooter.vx -= 1.55 * b.VX / b.spec.Speed
		shooter.vz -= 1.55 * b.VZ / b.spec.Speed
	}
}

func (b *projectile) rocketTravel(first bool) (dx, dy, dz, step float64) {
	if first {
		// Sweep all the way from the hand to the muzzle, including point-blank walls.
		t := .81 / b.spec.Speed
		if b.remaining < b.spec.Reach {
			t = dt // The hand-to-muzzle sweep already ran in alignMuzzle.
		}
		dx, dy, dz = b.VX*t, b.VY*t, b.VZ*t
	} else {
		pos, velocity := b.body.GetPosition(), b.body.GetLinearVelocity()
		b.VX, b.VZ = velocity.X, velocity.Y
		const drop = 1.25
		dx, dz = pos.X-b.X, pos.Y-b.Z
		dy = (b.VY - .5*drop*dt) * dt
		b.VY -= drop * dt
	}
	step = math.Sqrt(dx*dx + dy*dy + dz*dz)
	if step > b.remaining {
		scale := b.remaining / step
		return dx * scale, dy * scale, dz * scale, b.remaining
	}
	return
}

// Each slab follows the baked rail profile. A single tall box here would
// intercept shots travelling through the open space between bridge piers.
type railSurface struct {
	box
	bottom, top float64
}

var railSurfaceOnce sync.Once
var railSurfaces []railSurface

func elevatedSurfaces() []railSurface {
	railSurfaceOnce.Do(func() {
		if len(line.Stops) < 3 {
			return
		}
		center := line.Bridge
		for j := -bridgeRun; j < bridgeRun; j++ {
			i := float64(center + j)
			x, z, y := railPoint(i)
			a, c, h := railPoint(i + 1)
			yaw := math.Atan2(a-x, c-z)
			span := box{(a + x) * .5, (z + c) * .5, 5.26, 1.08, yaw}
			railSurfaces = append(railSurfaces, railSurface{span, math.Min(y, h) - .95, math.Max(y, h) + .12})
			if j%16 == 0 && j >= -64 && j <= 64 {
				railSurfaces = append(railSurfaces, railSurface{box{x, z, 2.97, 1.59, yaw}, -.8, y - 1.45},
					railSurface{box{x, z, 4.97, 1.89, yaw}, y - 1.55, y - .92})
			}
		}
	})
	return railSurfaces
}

func (w *world) blastImpulse(b projectile) {
	if w.physics == nil {
		return
	}
	push := func(body *b2.B2Body, height, reach, force float64, car *shuttle) {
		q := body.GetWorldCenter()
		dx, dz := q.X-b.X, q.Y-b.Z
		length := math.Hypot(dx, dz)
		distance := math.Hypot(math.Max(0, length-reach), b.Y-height)
		if distance >= rocketBlastRadius {
			return
		}
		if length < .001 {
			dx, dz, length = 1, 0, 1
		}
		impulse := force * math.Pow(1-distance/rocketBlastRadius, 2) * body.GetMass()
		body.ApplyLinearImpulseToCenter(vec(dx/length*impulse, dz/length*impulse), true)
		if car != nil {
			// Drive reads forward velocity from the snapshot at the next tick.
			v := body.GetLinearVelocity()
			car.Speed = v.X*math.Sin(car.Angle) + v.Y*math.Cos(car.Angle)
		}
	}
	for _, body := range w.physics.props {
		push(body, .46, .36, 8.2, nil)
	}
	for i, body := range w.physics.cars {
		car := w.at(i)
		if car.spec().Rotor == 0 {
			push(body, .91, car.spec().W*.5, 2.7, car)
		}
	}
}
