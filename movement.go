package main

const (
	crouchMultiplier = .5
	jumpSpeed        = 4.8 // m/s
	jumpGravity      = 16  // m/s^2
	jumpTicks        = 2 * jumpSpeed / (jumpGravity * dt)
	// Leave two grounded snapshots between jumps, even under repeated commands.
	jumpRecoveryTicks = 8
)

func (w *world) jump(p *player) {
	if p.HP == 0 || w.Tick < p.stunUntil || p.Lock > 0 || p.swing != nil {
		return
	}
	if p.jumpLandTick != 0 && w.Tick < p.jumpLandTick+jumpRecoveryTicks {
		return
	}
	if w.mount(p.ID) != nil || w.car(p.ID) != nil {
		return
	}
	p.jumpLandTick = w.Tick + jumpTicks
	p.JumpEnd = p.jumpLandTick
	p.Crouching = false
}

func (p *player) resetPosture() {
	p.Crouching, p.JumpY, p.JumpEnd, p.jumpLandTick = false, 0, 0, 0
}

func (p *player) stepPosture(tick int64) {
	if tick >= p.jumpLandTick {
		p.JumpY, p.JumpEnd = 0, 0
		p.Crouching = p.HP > 0 && p.keys&crouch != 0
		return
	}
	// Measure from the current deck; horizontal movement still uses its normal bounds.
	t := float64(tick-(p.jumpLandTick-jumpTicks)) * dt
	p.JumpY = t * (jumpSpeed - .5*jumpGravity*t)
	p.Crouching = false
}
