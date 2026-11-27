// Oyuncu: görünmez fizik gövdesi (Zone) + ayrı görsel sprite (squash/stretch gövdeyi bozmasın diye).
// Arcade fizik: hızlı ivme, coyote time, zıplama tamponu, değişken zıplama, çift zıplama.
import { PHYS } from '../config.js';
import { ctl } from './input.js';

const ACC_G = 2200, DEC_G = 2600, ACC_A = 1500, DEC_A = 800, TURN = 1.6;
const MAX_FALL = 430, CUT = 0.45, CUT_MIN_MS = 45;
export const BODY_W = 10, BODY_H = 13;

const approach = (v, t, a) => (v < t ? Math.min(v + a, t) : Math.max(v - a, t));

export class Player {
  constructor(scene, x, bottomY, opts) {
    this.scene = scene;
    this.zone = scene.add.zone(x, bottomY - BODY_H / 2, BODY_W, BODY_H);
    scene.physics.add.existing(this.zone);
    const b = this.b = this.zone.body;
    b.setGravityY(PHYS.gravity);
    b.setMaxVelocity(420, MAX_FALL);
    b.setCollideWorldBounds(true);
    this.pf = opts.frames;
    this.armed = !!opts.blaster;
    this.canDouble = !!opts.doubleJump;
    this.sprite = scene.add.sprite(x, bottomY, this.pf.key, this.pf.f[this.armed ? 0 : 3]).setOrigin(0.5, 1).setDepth(20);
    this.facing = 1;
    this.sx = 1; this.sy = 1;
    this.lastGround = -1e9; this.onGround = false;
    this.jumping = false; this.doubleUsed = false; this.cuttable = false; this.jumpT = 0;
    this.lastJumpSeen = ctl.jumpAt;
    this.lockUntil = 0; this.invulnUntil = 0;
    this.airVy = 0; this.runT = 0;
    this.frozen = false;
    this.onJump = null; this.onLand = null; // Game bağlar
  }

  get cx() { return this.b.x + this.b.halfWidth; }
  get bottom() { return this.b.y + this.b.height; }

  update(time, dt) {
    if (this.frozen) return;
    const b = this.b;
    const onGround = b.blocked.down || b.touching.down;
    if (onGround) {
      if (!this.onGround && b.velocity.y >= 0) this.land();
      this.lastGround = time;
      if (b.velocity.y >= 0) { this.jumping = false; this.doubleUsed = false; }
    } else {
      this.airVy = b.velocity.y;
    }
    this.onGround = onGround;

    // Yatay hareket — hızlı ivme, ters yöne dönüşte daha da hızlı
    if (time >= this.lockUntil) {
      const dir = (ctl.right ? 1 : 0) - (ctl.left ? 1 : 0);
      const target = dir * PHYS.runSpeed;
      let a = onGround ? (dir ? ACC_G : DEC_G) : (dir ? ACC_A : DEC_A);
      if (dir && Math.sign(b.velocity.x) === -dir) a *= TURN;
      b.setVelocityX(approach(b.velocity.x, target, a * dt));
      if (dir) this.facing = dir;
    }

    // Zıplama: tampon + coyote + çift zıplama
    const fresh = ctl.jumpAt > this.lastJumpSeen;
    if (time - ctl.jumpAt <= PHYS.jumpBufferMs) {
      const coyote = !this.jumping && time - this.lastGround <= PHYS.coyoteMs;
      if ((onGround && !this.jumping) || coyote) {
        this.jump(time, PHYS.jumpVel, false);
        ctl.jumpAt = -1e9;
      } else if (fresh && this.canDouble && !this.doubleUsed && !onGround) {
        this.jump(time, PHYS.doubleJumpVel, true);
        ctl.jumpAt = -1e9;
      }
    }
    this.lastJumpSeen = ctl.jumpAt;

    // Değişken zıplama: tuş erken bırakılırsa yükseliş kısalır
    if (this.cuttable && !ctl.jump && b.velocity.y < 0 && time - this.jumpT >= CUT_MIN_MS) {
      b.setVelocityY(b.velocity.y * CUT);
      this.cuttable = false;
    }
    if (b.velocity.y >= 0) this.cuttable = false;
  }

  jump(time, v, dbl) {
    this.b.setVelocityY(-v);
    this.jumping = true;
    this.cuttable = true;
    this.jumpT = time;
    if (dbl) this.doubleUsed = true;
    this.sx = 0.5; this.sy = 1.5;
    this.onJump?.(dbl);
  }

  // Yay / ezme sekmesi
  bounce(time, v, cuttable) {
    this.b.setVelocityY(-v);
    this.jumping = true;
    this.cuttable = cuttable;
    this.jumpT = time;
    this.doubleUsed = false;
    this.sx = 0.6; this.sy = 1.4;
  }

  land() {
    const hard = this.airVy > 140;
    if (hard) { this.sx = 1.25; this.sy = 0.75; } else { this.sx = 1.1; this.sy = 0.9; }
    this.onLand?.(hard);
  }

  syncVisual(time, dt) {
    const b = this.b, s = this.sprite, f = this.pf.f;
    const k = Math.min(1, dt * 10);
    this.sx += (1 - this.sx) * k;
    this.sy += (1 - this.sy) * k;
    s.setPosition(Math.round(this.cx), Math.round(this.bottom));
    s.setScale(this.sx, this.sy);
    s.setFlipX(this.facing < 0);
    const base = this.armed ? 0 : 3;
    let fr = f[base];
    if (!this.onGround) fr = f[base + 1];
    else if (Math.abs(b.velocity.x) > 12) {
      this.runT += dt;
      fr = Math.floor(this.runT / 0.09) % 2 ? f[base + 1] : f[base];
    } else this.runT = 0;
    s.setFrame(fr);
    s.setAlpha(time < this.invulnUntil ? (Math.floor(time / 70) % 2 ? 0.25 : 1) : 1);
  }
}
