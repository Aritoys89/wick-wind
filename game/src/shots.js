// shots.js — deterministic staging for the four screenshots. Each shot
// reseeds the world, lets the real simulation run on the autopilot for a
// fixed number of fixed-length steps, then adjusts the few values the
// shot exists to show. Nothing here draws; it only arranges the world
// that render.js then draws, so a screenshot is a render of the game
// itself, reproducible from its seed alone.

import { VIEW_W, FLOOR_Y } from './config.js';

const STEP = 1 / 30;

function simulate(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) world.update(STEP, { mode: 'auto' });
  world.events.length = 0;
  world.popups.length = 0;
}

/**
 * Stage one shot by name ('cover' | 'play' | 'twist' | 'over').
 * Returns the ui fields main.js should render with.
 */
export function stageShot(world, name, seed) {
  world.rng.reseed(seed);
  world.reset();

  if (name === 'cover') {
    simulate(world, 2.4);
    world.player.x = VIEW_W / 2;
    world.player.y = 552;
    world.player.fuel = 96; // the flame at its biggest, under the title
    return { screen: 'title', best: 0, timeAlive: 0 };
  }

  if (name === 'play') {
    simulate(world, 26); // into wave 2, with a real score on the board
    const p = world.player;
    p.fuel = 74;
    world.combo = Math.max(world.combo, 1.8);
    world.embersCaught = Math.max(world.embersCaught, 8);
    // The gust mid-blast, leaves streaming across the whole room.
    world.gust.phase = 'blow';
    world.gust.dir = 1;
    world.gust.timer = 1.4;
    for (let i = 0; i < 9; i++) {
      world.leaves.push({
        x: world.rng.range(60, VIEW_W - 60),
        y: world.rng.range(130, FLOOR_Y - 40),
        vx: 340, vy: 0,
        rot: world.rng.range(0, 6.28), vr: 2, ttl: 3,
      });
    }
    // A moth crossing and a wax pool waiting, if the sim did not provide.
    if (world.moths.length === 0) {
      world.spawnMoth();
      world.moths[0].x = p.x + 150;
      world.moths[0].baseY = p.y - 120;
    }
    if (world.pools.length === 0) {
      world.pools.push({ x: 905, y: FLOOR_Y - 12, r: 60, ttl: 6 });
    }
    world.popup(p.x + 6, p.y - world.flameR - 16, '+17', '#FFD166', 20);
    return { screen: 'play', best: world.score, timeAlive: 26 };
  }

  if (name === 'twist') {
    simulate(world, 7);
    const p = world.player;
    p.x = VIEW_W / 2 - 60;
    p.y = 452;
    p.fuel = 8; // seconds from dark: the light circle is a coin
    p.wicks = 2;
    world.combo = 1.3;
    world.embersCaught = Math.max(world.embersCaught, 3);
    world.leaves.length = 0; // no gust clutter in this frame
    world.gust.phase = 'calm';
    world.gust.timer = 5;
    // Rain all around the little flame, none of it touching — yet.
    // Half falls close enough to catch the flame's last light.
    for (let i = 0; i < 12; i++) {
      const near = i < 6;
      const drop = {
        x: p.x + world.rng.range(52, 150) * (i % 2 === 0 ? -1 : 1),
        y: near ? p.y - world.rng.range(40, 250) : world.rng.range(50, 380),
        vy: 350, counted: true,
      };
      if (!near) drop.x = p.x + world.rng.range(-260, 260);
      world.rain.push(drop);
    }
    return { screen: 'play', best: world.score, timeAlive: 41 };
  }

  if (name === 'over') {
    simulate(world, 21);
    world.score = Math.max(world.score, 311);
    world.player.wicks = 0;
    world.player.fuel = 2; // no flame, almost no light left in the room
    world.over = true;
    world.burstSmoke(world.player.x, world.player.y - 10);
    return { screen: 'over', best: world.score, timeAlive: 23 };
  }

  throw new Error(`unknown shot: ${name}`);
}
