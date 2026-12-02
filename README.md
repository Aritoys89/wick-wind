# WICK & WIND

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Aritoys89/wick-wind/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Aritoys89/wick-wind/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

A one-flame arcade game, built for the make.fun bounty
[Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000).

You are the last candle flame in a darkening room. Catch the gold embers
to feed your light, dodge the blue rain that would snuff you out, and
ride the gusts that shove you sideways. The twist: **the light radius IS
the health bar** — no health bar is drawn anywhere; when the circle of
light around your flame shrinks to a coin, you are seconds from dark.
Three wicks, a combo multiplier that pays for greed, near-miss bonuses
that pay for risk, wax pools that regrow your flame while you sit in
the open, and moths that steal your embers unless you catch them first.
Every 25 seconds the wave turns: more rain, faster embers, harder wind.

## Play

Serve the game folder and open it in a desktop browser:

```
node serve.ts
# then open http://localhost:8080
```

Move with the mouse or the arrow keys / WASD. Click or press SPACE to
start; R relights after the flame goes out; M mutes. All sound is
synthesized live with WebAudio — the game loads no assets and makes no
network requests.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json` with the vendored
  library under `vendor/`.
- `game/index.html` — the page; `game/src/` holds the game, one file
  per job: `config.js` (constants + palette), `random.js` (seeded RNG),
  `input.js` (keyboard + mouse), `audio.js` (synthesized sounds),
  `world.js` (simulation), `render.js` (canvas, darkness, HUD),
  `shots.js` (deterministic screenshot staging), `main.js` (loop +
  screens).
- `screenshots/` — four renders of the game itself, staged with the
  `?shot=` hook described in `shots.json`.

## License

MIT — see `LICENSE`.
