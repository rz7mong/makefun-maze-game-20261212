# LANTERNFALL: The Sunken Hedge

[![Best Maze Game](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![Rank](https://make.fun/badge/best-maze-game-20261212-1200/rz7mong/makefun-maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![Reward](https://make.fun/badge/best-maze-game-20261212-1200/rz7mong/makefun-maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

You are a lantern keeper crossing five fog-bound hedge mazes before your
oil runs dry. The exit gate throws a vertical gold beam through the fog,
so the way out is always marked — finding a route to it is the game. A
parchment map on the right fills in as you walk, and every run is timed
and counted: time, steps, wrong turns, map percent and remaining oil all
feed your score and stars.

## How to play

- **WASD / arrow keys** — move smoothly through the hedge. Bumping a wall
  squashes the keeper and shakes the frame: dead ends can be felt.
- **Click an explored cell** (in the hedge or on the map) — walk the
  shortest revealed route there. Click fog to chalk it for later.
- **SPACE — Lantern Flare**: +3 cells of sight for 1.2 seconds, revealing
  the map in the ring. Costs 12% oil. Peek down a branch before you commit.
- **C — Chalk Mark**: a big white cross on your cell (up to 12), shown in
  the hedge and on the map. Mark the dead ends you have already tried.
- **Q — Compass Pulse**: a wave and a bold arrow point at the exit gate.
  Emergency help costs +5 seconds on the run clock.
- **M / Tab — Full Map**: the parchment map takes the whole screen.
- **R** — restart the maze (same seed). **Enter** — next maze after a finish.

Wrong turns cost: entering a dead end adds time, steps and oil burn, and
docks your score. Oil bottles hide in dead ends, so a wrong turn can pay
instead. From maze 3, copper keys open locked gates on the route to the
exit; from maze 4, magenta thorn beds slow you and leak oil. If the oil
runs out the lantern gutters to a small radius and scoring stops — the
run can still be finished, badly.

## The five mazes

1. **The Outer Hedge** (21×15) — learn the lantern, the beam and the map.
2. **Fog Garden** (27×19) — a smaller lantern radius, more oil to find.
3. **The Locked Court** (31×21) — one copper key, one locked gate.
4. **Thornwater** (35×25) — blue-grey stone, copper water, thorn beds.
5. **The Sunken Heart** (41×31) — two keys, thick fog, thorns everywhere.

## Systems

- Seeded recursive-backtracker maze generation with 12% braiding (loops
  give real alternate routes), exit at the BFS-farthest cell.
- Fog of war: lantern radius 3.5→2.5 cells, explored cells permanent on
  the map, dimmed but visible in the hedge.
- Filling parchment map with gold dashed route trail, keeper dot, exit
  star, chalk, key and gate icons, and a live MAP percent.
- Timed, counted runs: clock from the first step, steps, wrong turns,
  oil drain over ~150 seconds, score and 1–3 stars per maze.
- Three route-changing tools (flare, chalk, compass), click-to-walk
  pathfinding over revealed cells only.
- Keys and locked gates, oil bottles, thorn beds, five themed levels.
- Synthetic WebAudio: leaf steps, wall bumps, flare whoosh, gate rumble,
  dawn fanfare, wind ambience. No audio files.
- Canvas 2D rendering, zero network requests, zero external assets.

## Run locally

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` directly in a browser — it is plain static
files with no build step. Hand-in (copies `game/` and `screenshots/` to
the output directory and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

One file, one job: `game/js/maze.js` (generation), `player.js`
(movement), `fog.js` (lantern and explored map), `tools.js` (chalk,
compass, oil), `run.js` (timer, counting, score), `render.js` (hedge,
beam, keeper, dawn), `minimap.js` (parchment map), `hud.js` (run HUD,
results), `audio.js` (synthetic sound), `levels.js` (the five mazes),
`shots.js` (deterministic screenshot staging), `main.js` (boot and loop).
