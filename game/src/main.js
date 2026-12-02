// main.js — the loop and the screens. Three screens share one world:
// 'title' (the world runs itself on the autopilot behind the title),
// 'play' (the player steers), 'over' (the world freezes, dressing drifts).
// A ?shot=<name>&seed=<n> URL stages one deterministic frame instead of
// starting the loop — that is how the screenshots in shots.json are taken.

import { Rng } from './random.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const input = new Input(canvas);
const sound = new Sound();
const params = new URLSearchParams(location.search);

let best = 0;
try {
  best = Number(localStorage.getItem('wickwind-best') ?? 0) || 0;
} catch {
  best = 0; // storage can be unavailable; the game does not need it
}

const shotName = params.get('shot');
if (shotName) {
  const seed = Number(params.get('seed') ?? 1) || 1;
  const world = new World(new Rng(seed));
  const ui = stageShot(world, shotName, seed);
  renderer.draw(world, ui);
  window.__wick = { world, staged: shotName };
  window.__shotReady = true;
} else {
  startGame();
}

function startGame() {
  const world = new World(new Rng((Date.now() % 2147483647) + 1));
  const ui = { screen: 'title', best, timeAlive: 0 };
  window.__wick = { world, ui, input, sound };

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;

    if (input.takePress('m')) sound.toggleMute();

    if (ui.screen === 'title') {
      world.update(dt, { mode: 'auto' });
      if (world.over) world.reset(); // the title demo never stays dark
      if (input.takeClick() || input.takePress(' ') || input.takePress('enter')) {
        sound.unlock();
        sound.relight();
        world.reset();
        ui.screen = 'play';
        ui.timeAlive = 0;
      }
    } else if (ui.screen === 'play') {
      ui.timeAlive += dt;
      world.update(dt, {
        mode: 'player',
        axis: input.axis(),
        keyboardActive: input.keyboardActive,
        mouseX: input.mouseX,
        mouseY: input.mouseY,
        mouseSeen: input.mouseSeen,
      });
      if (world.over) {
        ui.screen = 'over';
        if (world.score > ui.best) {
          ui.best = world.score;
          try {
            localStorage.setItem('wickwind-best', String(ui.best));
          } catch { /* best is a nicety, not a save file */ }
        }
      }
    } else if (ui.screen === 'over') {
      world.update(dt, { mode: 'auto' }); // dressing only; update() early-outs on over
      if (input.takeClick() || input.takePress('r') || input.takePress(' ')) {
        sound.unlock();
        sound.relight();
        world.reset();
        ui.screen = 'play';
        ui.timeAlive = 0;
      }
    }

    for (const ev of world.events) playEvent(ev, world);
    world.events.length = 0;
    renderer.draw(world, ui);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function playEvent(ev, world) {
  switch (ev) {
    case 'ember': sound.ember(world.combo); break;
    case 'close': sound.closeCall(); break;
    case 'rain': sound.rainHit(); break;
    case 'gust': sound.gust(); break;
    case 'moth': sound.moth(); break;
    case 'wave': sound.waveHorn(); break;
    case 'wick': sound.wickLost(); break;
    case 'over': sound.wickLost(); break;
  }
}
