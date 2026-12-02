// world.js — the simulation: flame, embers, rain, gusts, moths, wax pools,
// waves and scoring. It knows nothing about pixels beyond the view size;
// render.js reads this state, main.js feeds it input and drains its events.
//
// The one rule everything hangs on: the flame's fuel is its health, and
// both the flame radius and the light radius derive from fuel alone — so
// "how much light is left" and "how much life is left" are the same number.

import {
  VIEW_W, FLOOR_Y, FUEL_MAX, FUEL_START, FUEL_AFTER_WICK, FUEL_BURN_PER_SEC,
  FUEL_PER_EMBER, FUEL_RAIN_HIT, FUEL_WAX_PER_SEC, FLAME_R_MIN, FLAME_R_MAX,
  LIGHT_PER_FLAME, CATCH_PAD, WICKS_START, WAVE_SECONDS, SCORE_EMBER,
  SCORE_CLOSE, SCORE_MOTH, COMBO_STEP, COMBO_MAX, GUST_TELEGRAPH_SEC,
  GUST_BLOW_SEC, GUST_FORCE, PLAYER_SPEED, PLAYER_FOLLOW,
} from './config.js';

export class World {
  constructor(rng) {
    this.rng = rng;
    this.reset();
  }

  reset() {
    this.time = 0;
    this.wave = 1;
    this.score = 0;
    this.combo = 1;
    this.embersCaught = 0;
    this.player = {
      x: VIEW_W / 2, y: 470, vx: 0, vy: 0,
      fuel: FUEL_START, wicks: WICKS_START, invuln: 0, resting: false,
    };
    this.embers = [];
    this.rain = [];
    this.leaves = [];
    this.moths = [];
    this.pools = [];
    this.popups = [];
    this.smoke = [];
    this.gust = { phase: 'calm', dir: 1, timer: 2.6, force: 0 };
    this.spawnTimers = { ember: 0.3, rain: 0.8, moth: 6, pool: 4 };
    this.events = [];
    this.over = false;
  }

  /** Flame radius for a fuel level: the visual half of the health bar. */
  static flameRadius(fuel) {
    const t = Math.max(0, Math.min(1, fuel / FUEL_MAX));
    return FLAME_R_MIN + (FLAME_R_MAX - FLAME_R_MIN) * Math.pow(t, 0.8);
  }

  get flameR() {
    return World.flameRadius(this.player.fuel);
  }

  /** Light radius: the other half. When this reaches the walls, you are safe-ish; when it shrinks to a coin, you are not. */
  get lightR() {
    return this.flameR * LIGHT_PER_FLAME;
  }

  popup(x, y, text, color = '#F5EFE0', size = 22) {
    this.popups.push({ x, y, text, color, size, ttl: 1.05 });
  }

  // ---- spawning -----------------------------------------------------------

  spawnEmber(x = null) {
    this.embers.push({
      x: x ?? this.rng.range(50, VIEW_W - 50),
      y: -14,
      vy: this.rng.range(105, 135) + this.wave * 9,
      sway: this.rng.range(0, Math.PI * 2),
      r: 7,
    });
  }

  spawnRain(x = null) {
    this.rain.push({
      x: x ?? this.rng.range(20, VIEW_W - 20),
      y: -18,
      vy: this.rng.range(320, 380) + this.wave * 26,
      counted: false,
    });
  }

  spawnMoth() {
    const dir = this.rng.sign();
    this.moths.push({
      x: dir > 0 ? -40 : VIEW_W + 40,
      baseY: this.rng.range(170, 330),
      dir, t: this.rng.range(0, 9),
      speed: this.rng.range(120, 165),
    });
  }

  spawnPool() {
    this.pools.push({
      x: this.rng.range(150, VIEW_W - 150),
      y: FLOOR_Y - this.rng.range(6, 26),
      r: this.rng.range(52, 68),
      ttl: 7,
    });
  }

  // ---- the loop -----------------------------------------------------------

  /**
   * Advance the world. `control` is one of:
   *   { mode: 'player', axis, keyboardActive, mouseX, mouseY, mouseSeen }
   *   { mode: 'auto' }  — the autopilot (title screen, scripted play)
   */
  update(dt, control) {
    if (this.over) {
      this.updateDressing(dt);
      return;
    }
    this.time += dt;
    const nextWave = Math.floor(this.time / WAVE_SECONDS) + 1;
    if (nextWave !== this.wave) {
      this.wave = nextWave;
      this.events.push('wave');
      this.popup(VIEW_W / 2, 190, `WAVE ${this.wave}`, '#FFD166', 34);
    }

    this.updatePlayer(dt, control);
    this.updateGust(dt);
    this.updateSpawning(dt);
    this.updateEntities(dt);
    this.updateDressing(dt);

    const p = this.player;
    p.fuel -= FUEL_BURN_PER_SEC * dt;
    p.invuln = Math.max(0, p.invuln - dt);
    if (p.fuel <= 0) this.spendWick();
  }

  updatePlayer(dt, control) {
    const p = this.player;
    if (control.mode === 'player' && !control.keyboardActive && control.mouseSeen) {
      // Mouse: the flame leans after the pointer, position-led.
      const k = Math.min(1, dt * PLAYER_FOLLOW);
      p.x += (control.mouseX - p.x) * k;
      p.y += (control.mouseY - p.y) * k;
      p.vx = 0;
      p.vy = 0;
    } else {
      // Keyboard and autopilot both steer by wanting a velocity.
      let wantX = 0;
      let wantY = 0;
      if (control.mode === 'auto') {
        const target = this.autopilotTarget();
        wantX = Math.max(-540, Math.min(540, (target.x - p.x) * 4.2));
        wantY = Math.max(-420, Math.min(420, (target.y - p.y) * 4.2));
      } else {
        wantX = control.axis.x * PLAYER_SPEED;
        wantY = control.axis.y * PLAYER_SPEED;
      }
      const blend = Math.min(1, dt * 9);
      p.vx += (wantX - p.vx) * blend;
      p.vy += (wantY - p.vy) * blend;
    }
    // The gust shoves whatever control scheme is in charge.
    if (this.gust.phase === 'blow') p.x += this.gust.dir * this.gust.force * 0.36 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.x = Math.max(28, Math.min(VIEW_W - 28, p.x));
    p.y = Math.max(110, Math.min(FLOOR_Y - 14, p.y));

    // Resting in a wax pool trades safety for growth.
    p.resting = this.pools.some((pool) => Math.hypot(pool.x - p.x, pool.y - p.y) < pool.r);
    if (p.resting && p.fuel < FUEL_MAX) {
      p.fuel = Math.min(FUEL_MAX, p.fuel + FUEL_WAX_PER_SEC * dt);
      if (this.rng.float() < dt * 2.2) {
        this.popup(p.x + this.rng.range(-16, 16), p.y - this.flameR - 12, '+wax', '#FFE9A8', 15);
      }
    }
  }

  /** Where the autopilot wants to be: the lowest ember, dodging the rain column above it. */
  autopilotTarget() {
    const p = this.player;
    let target = { x: VIEW_W / 2, y: 470 };
    let best = -Infinity;
    for (const e of this.embers) {
      if (e.y > best) {
        best = e.y;
        target = { x: e.x, y: Math.min(e.y + 130, FLOOR_Y - 60) };
      }
    }
    for (const drop of this.rain) {
      if (drop.y > 40 && drop.y < p.y && Math.abs(drop.x - p.x) < 52) {
        target.x = p.x + (p.x < drop.x ? -150 : 150);
      }
    }
    return target;
  }

  updateGust(dt) {
    const g = this.gust;
    g.timer -= dt;
    if (g.phase === 'calm' && g.timer <= 0) {
      g.phase = 'telegraph';
      g.dir = this.rng.sign();
      g.timer = GUST_TELEGRAPH_SEC;
      g.force = GUST_FORCE + this.wave * 55;
    } else if (g.phase === 'telegraph') {
      this.scatterLeaves(dt, 6, g.dir, 60);
      if (g.timer <= 0) {
        g.phase = 'blow';
        g.timer = GUST_BLOW_SEC;
        this.events.push('gust');
      }
    } else if (g.phase === 'blow') {
      this.scatterLeaves(dt, 26, g.dir, 340);
      if (g.timer <= 0) {
        g.phase = 'calm';
        g.timer = this.rng.range(5.5, 9.5);
      }
    }
  }

  scatterLeaves(dt, rate, dir, speed) {
    if (this.rng.float() >= rate * dt) return;
    this.leaves.push({
      x: dir > 0 ? -16 : VIEW_W + 16,
      y: this.rng.range(120, FLOOR_Y - 30),
      vx: dir * speed * this.rng.range(0.7, 1.3),
      vy: this.rng.range(-24, 24),
      rot: this.rng.range(0, 6.28),
      vr: this.rng.range(-4, 4),
      ttl: 4,
    });
  }

  updateSpawning(dt) {
    const t = this.spawnTimers;
    t.ember -= dt;
    if (t.ember <= 0) {
      this.spawnEmber();
      t.ember = this.rng.range(0.55, 1.05);
    }
    t.rain -= dt;
    if (t.rain <= 0) {
      this.spawnRain();
      t.rain = Math.max(0.15, this.rng.range(0.34, 0.6) - this.wave * 0.035);
    }
    t.moth -= dt;
    if (t.moth <= 0) {
      this.spawnMoth();
      t.moth = this.rng.range(11, 17);
    }
    t.pool -= dt;
    if (t.pool <= 0) {
      this.spawnPool();
      t.pool = this.rng.range(9, 14);
    }
  }

  updateEntities(dt) {
    const p = this.player;
    const r = this.flameR;

    // Embers fall, sway, and are caught by the flame's catch ring.
    for (const e of this.embers) {
      e.y += e.vy * dt;
      e.sway += dt * 2.4;
      e.x += Math.sin(e.sway) * 14 * dt;
      // A moth nearby vacuums embers away — catch it or lose the feed.
      for (const m of this.moths) {
        const d = Math.hypot(m.x - e.x, m.y - e.y);
        if (d < 95) {
          e.x += ((m.x - e.x) / d) * 130 * dt;
          e.y += ((m.y - e.y) / d) * 130 * dt;
        }
      }
      if (Math.hypot(e.x - p.x, e.y - p.y) < r + CATCH_PAD + e.r) {
        e.dead = true;
        this.embersCaught++;
        const gained = Math.round(SCORE_EMBER * this.combo);
        this.score += gained;
        this.popup(e.x, e.y - 14, `+${gained}`, '#FFD166', 20);
        p.fuel = Math.min(FUEL_MAX, p.fuel + FUEL_PER_EMBER);
        this.combo = Math.min(COMBO_MAX, this.combo + COMBO_STEP);
        this.events.push('ember');
      } else if (e.y > FLOOR_Y + 16) {
        e.dead = true; // hit the floorboards and went out
      }
    }
    this.embers = this.embers.filter((e) => !e.dead);

    // Rain: a hit costs fuel and the combo; a near miss pays for the risk.
    for (const drop of this.rain) {
      drop.y += drop.vy * dt;
      if (this.gust.phase === 'blow') drop.x += this.gust.dir * 36 * dt;
      const d = Math.hypot(drop.x - p.x, drop.y - p.y);
      if (d < r + 5 && p.invuln <= 0) {
        drop.dead = true;
        p.fuel -= FUEL_RAIN_HIT;
        this.combo = 1;
        this.popup(p.x, p.y - r - 18, 'OUCH!', '#6EC6FF', 22);
        this.burstSmoke(p.x, p.y - r);
        this.events.push('rain');
      } else if (!drop.counted && drop.y > p.y + r && Math.abs(drop.x - p.x) < r + 36) {
        drop.counted = true;
        this.score += SCORE_CLOSE;
        this.popup(p.x + (drop.x < p.x ? -34 : 34), p.y - 6, 'CLOSE!', '#F5EFE0', 17);
        this.events.push('close');
      }
      if (drop.y > FLOOR_Y + 20) drop.dead = true;
    }
    this.rain = this.rain.filter((d) => !d.dead);

    // Moths cross on a sine path; touching one is a fat bonus.
    for (const m of this.moths) {
      m.t += dt;
      m.x += m.dir * m.speed * dt;
      m.y = m.baseY + Math.sin(m.t * 2.6) * 34;
      if (Math.hypot(m.x - p.x, m.y - p.y) < r + 20) {
        m.dead = true;
        this.score += SCORE_MOTH;
        this.popup(m.x, m.y - 20, `+${SCORE_MOTH} MOTH!`, '#FFE9A8', 24);
        this.events.push('moth');
      }
      if (m.x < -70 || m.x > VIEW_W + 70) m.dead = true;
    }
    this.moths = this.moths.filter((m) => !m.dead);

    for (const pool of this.pools) pool.ttl -= dt;
    this.pools = this.pools.filter((pool) => pool.ttl > 0);
    for (const leaf of this.leaves) {
      leaf.x += leaf.vx * dt;
      leaf.y += leaf.vy * dt + Math.sin(this.time * 3 + leaf.rot) * 12 * dt;
      leaf.rot += leaf.vr * dt;
      leaf.ttl -= dt;
    }
    this.leaves = this.leaves.filter((l) => l.ttl > 0 && l.x > -30 && l.x < VIEW_W + 30);
  }

  burstSmoke(x, y) {
    for (let i = 0; i < 7; i++) {
      this.smoke.push({
        x: x + this.rng.range(-10, 10), y,
        vx: this.rng.range(-26, 26), vy: this.rng.range(-64, -30),
        ttl: this.rng.range(0.5, 0.95),
      });
    }
  }

  spendWick() {
    const p = this.player;
    p.wicks--;
    this.burstSmoke(p.x, p.y - 6);
    if (p.wicks <= 0) {
      this.over = true;
      this.events.push('over');
      return;
    }
    p.fuel = FUEL_AFTER_WICK;
    p.invuln = 1.6;
    this.combo = 1;
    this.popup(p.x, p.y - 44, 'A WICK IS SPENT', '#FFB347', 24);
    this.events.push('wick');
  }

  /** Popups and smoke keep drifting even on the game-over screen. */
  updateDressing(dt) {
    for (const s of this.smoke) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.ttl -= dt;
    }
    this.smoke = this.smoke.filter((s) => s.ttl > 0);
    for (const pop of this.popups) {
      pop.y -= 34 * dt;
      pop.ttl -= dt;
    }
    this.popups = this.popups.filter((pop) => pop.ttl > 0);
  }
}
