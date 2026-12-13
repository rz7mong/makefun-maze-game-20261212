// Deterministic screenshot staging: each shot loads a real level, walks a
// real route into the trail, fills the explored map to an exact percent,
// and freezes a live moment (flare ring, compass wave, dawn) for capture.
// Staging sets game state only; every pixel is rendered by the game code.
import {
  bfsPath, cellHash, cellIndex, cellXY, isDeadEnd, openNeighbours,
} from "./maze.js";
import { VIEW } from "./render.js";

const VIEW_COLS = VIEW.playW / VIEW.cell;
const VIEW_ROWS = VIEW.playH / VIEW.cell;

function clampCamera(state, cx, cy, minY) {
  state.camX = Math.max(0, Math.min(state.maze.cols - VIEW_COLS, cx));
  state.camY = Math.max(minY || 0, Math.min(state.maze.rows - VIEW_ROWS, cy));
  state.camLocked = true;
}

function placePlayer(state, cell, faceX, faceY) {
  const { x, y } = cellXY(state.maze, cell);
  state.player.x = x + 0.5;
  state.player.y = y + 0.5;
  state.player.faceX = faceX;
  state.player.faceY = faceY;
  state.player.lean = 1;
  state.player.moving = true;
  state.player.walkPhase = 2.2;
  state.lastCell = cell;
}

function setRunStats(state, elapsed, steps, wrongTurns, oil) {
  state.elapsed = elapsed;
  state.steps = steps;
  state.wrongTurns = wrongTurns;
  state.oil = oil;
  state.timerRunning = true;
  state.message = "";
  state.messageT = 0;
}

// Grid distance (ignoring walls) from every cell to the walked trail, so
// explored fill grows organically around the route the keeper took.
function trailDistances(state) {
  const maze = state.maze;
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [];
  for (const cell of state.trail) {
    if (dist[cell] !== 0) {
      dist[cell] = 0;
      queue.push(cell);
    }
  }
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const { x, y } = cellXY(maze, cur);
    const around = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
    for (const [nx, ny] of around) {
      if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) continue;
      const next = cellIndex(maze, nx, ny);
      if (dist[next] !== -1) continue;
      dist[next] = dist[cur] + 1;
      queue.push(next);
    }
  }
  return dist;
}

// Fill explored to an exact map percent. `bias(x, y)` breaks ties toward
// one corner so the remaining fog gathers where the shot needs it.
function fillExploredTo(state, percent, bias, distWeight) {
  const maze = state.maze;
  const total = maze.cols * maze.rows;
  const target = Math.round((percent / 100) * total);
  const dist = trailDistances(state);
  const weight = distWeight === undefined ? 10 : distWeight;
  const cells = [];
  for (let i = 0; i < total; i++) {
    const { x, y } = cellXY(maze, i);
    cells.push({
      index: i,
      score: dist[i] * weight + (bias ? bias(x, y) : 0) + cellHash(x, y, 5) * 3,
    });
  }
  cells.sort((a, b) => a.score - b.score);
  state.explored = new Set();
  for (const cell of state.trail) state.explored.add(cell);
  for (const cell of cells) {
    if (state.explored.size >= target) break;
    state.explored.add(cell.index);
  }
  // Trim back to the exact target if the trail alone overshot it.
  if (state.explored.size > target) {
    const removable = cells
      .filter((c) => state.explored.has(c.index) && !state.trail.includes(c.index))
      .sort((a, b) => b.score - a.score);
    for (const cell of removable) {
      if (state.explored.size <= target) break;
      state.explored.delete(cell.index);
    }
  }
}

function walkTrailTo(state, cell) {
  const path = bfsPath(state.maze, state.maze.start, cell, null);
  state.trail = path && path.length > 1 ? path : [state.maze.start, cell];
  return state.trail;
}

function visibleCells(state) {
  const cells = [];
  const x0 = Math.max(0, Math.floor(state.camX));
  const x1 = Math.min(state.maze.cols - 1, Math.ceil(state.camX + VIEW_COLS));
  const y0 = Math.max(0, Math.floor(state.camY));
  const y1 = Math.min(state.maze.rows - 1, Math.ceil(state.camY + VIEW_ROWS));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) cells.push(cellIndex(state.maze, x, y));
  }
  return cells;
}

// Cover: mid-run in the dusk hedge, flare ring expanding, keeper in the
// left third leaning into the run, gold exit beam top-right, nearly filled
// parchment map, chalk in a dead end, an oil bottle glinting nearby.
export function stageCoverShot(api) {
  const { state, loadLevel } = api;
  loadLevel(0);
  const maze = state.maze;
  const exit = cellXY(maze, maze.exit);

  let best = null;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const dx = exit.x - x;
      const dy = y - exit.y;
      if (dx < 6 || dx > 8.5 || dy < 3 || dy > 5.5) continue;
      const cell = cellIndex(maze, x, y);
      const path = bfsPath(maze, maze.start, cell, null);
      if (!path || path.length < 35) continue;
      const score = Math.abs(dx - 7.2) + Math.abs(dy - 4.2) - Math.min(path.length, 90) * 0.01;
      if (!best || score < best.score) best = { cell, x, y, score };
    }
  }
  const playerCell = best ? best.cell : cellIndex(maze, 8, 6);
  walkTrailTo(state, playerCell);
  placePlayer(state, playerCell, 0.85, -0.5);
  // Camera rises above the hedge top: the full exit gate, its beam and
  // the EXIT label all sit inside the frame, keeper in the left third.
  clampCamera(state, exit.x + 0.5 - 11.6, -1.9, -1.9);
  fillExploredTo(state, 72, (x, y) => (y * 1.1 - x * 1.5), 4);

  const visible = visibleCells(state);
  const chalkSpot = visible.find(
    (cell) => cell !== playerCell && cell !== maze.exit && isDeadEnd(maze, cell),
  );
  state.chalk = chalkSpot !== undefined ? [chalkSpot] : [];
  if (chalkSpot !== undefined) state.explored.add(chalkSpot);
  const bottleSpot = visible.find(
    (cell) => cell !== playerCell && cell !== maze.exit && cell !== chalkSpot &&
      isDeadEnd(maze, cell),
  ) || visible.find((cell) => cell !== playerCell && cell !== maze.exit && cell !== chalkSpot);
  if (bottleSpot !== undefined && maze.oilBottles.length > 0) {
    maze.oilBottles[0].cell = bottleSpot;
    maze.oilBottles[0].taken = false;
    state.explored.add(bottleSpot);
  }
  // Re-trim to exactly 72% after forcing the chalk and bottle visible.
  fillExploredKeeping(state, 72, [chalkSpot, bottleSpot, playerCell]);

  state.flareT = 0.65;
  state.flareAge = 0.4;
  setRunStats(state, 97, 214, 4, 58);
  state.time = 12.4;
  return state;
}

function fillExploredKeeping(state, percent, keep) {
  const target = Math.round((percent / 100) * state.maze.cols * state.maze.rows);
  const keepSet = new Set(keep.filter((c) => c !== undefined));
  for (const cell of keepSet) state.explored.add(cell);
  if (state.explored.size <= target) return;
  const dist = trailDistances(state);
  const removable = [...state.explored]
    .filter((cell) => !keepSet.has(cell) && !state.trail.includes(cell))
    .sort((a, b) => dist[b] - dist[a]);
  for (const cell of removable) {
    if (state.explored.size <= target) break;
    state.explored.delete(cell);
  }
}

// Full parchment map of the Locked Court: 84% explored, fog gathered in
// the north-east corner, gold trail from the start flag to the keeper,
// exit star at the fog edge, four chalk marks, key and locked gate drawn.
export function stageMapShot(api) {
  const { state, loadLevel } = api;
  loadLevel(2);
  const maze = state.maze;
  const playerCell = cellIndex(maze, 20, 10);
  walkTrailTo(state, playerCell);
  placePlayer(state, playerCell, 0.7, -0.7);
  state.player.moving = false;

  // Fog bias: cells toward the north-east stay unexplored longest, so
  // the remaining 16% of fog gathers in that one corner only.
  fillExploredTo(state, 90, (x, y) => (x * 1.5 - y * 2.4) * 6, 1);
  // The exit star sits at the fog edge: its cell stays in fog.
  const keep = [playerCell];
  for (const key of maze.keys) keep.push(key.cell);
  for (const gate of maze.gates) keep.push(gate.cell);
  state.explored.delete(maze.exit);
  fillExploredKeeping(state, 90, keep);
  // Top back up to 84% from the south-west if deleting the exit dropped us.
  const target = Math.round(0.90 * maze.cols * maze.rows);
  if (state.explored.size < target) {
    const cells = [];
    for (let i = 0; i < maze.cols * maze.rows; i++) {
      if (state.explored.has(i) || i === maze.exit) continue;
      const { x, y } = cellXY(maze, i);
      cells.push({ index: i, score: x * 1.5 - y * 2.4 });
    }
    cells.sort((a, b) => a.score - b.score);
    for (const cell of cells) {
      if (state.explored.size >= target) break;
      state.explored.add(cell.index);
    }
  }

  const deadEnds = [];
  for (let i = 0; i < maze.cols * maze.rows; i++) {
    if (state.explored.has(i) && isDeadEnd(maze, i) && i !== maze.start) deadEnds.push(i);
  }
  state.chalk = [0.12, 0.38, 0.62, 0.88]
    .map((f) => deadEnds[Math.floor(f * Math.max(0, deadEnds.length - 1))])
    .filter((cell, i, arr) => cell !== undefined && arr.indexOf(cell) === i);

  state.keysHeld = 0;
  state.fullMap = true;
  setRunStats(state, 192, 486, 6, 52);
  state.time = 20.2;
  return state;
}

// Thornwater: blue-grey stone and copper water, the keeper before a big
// locked gate with the key in hand, magenta thorns alongside, oil critical
// and warning, compass arrow pointing on toward the exit.
export function stageThornwaterShot(api) {
  const { state, loadLevel } = api;
  loadLevel(3);
  const maze = state.maze;
  const gate = maze.gates[0];
  const gateXY = cellXY(maze, gate.cell);
  const approaches = openNeighbours(maze, gate.cell)
    .map((cell) => ({ cell, ...cellXY(maze, cell) }))
    .sort((a, b) => Math.abs(a.y - gateXY.y) - Math.abs(b.y - gateXY.y) || a.x - b.x);
  const approachCell = approaches.length > 0 ? approaches[0].cell : cellIndex(maze, gateXY.x - 2, gateXY.y);
  const gatePath = bfsPath(maze, maze.start, approachCell, null);
  const playerCell = gatePath && gatePath.length > 3
    ? gatePath[gatePath.length - 3] : approachCell;
  walkTrailTo(state, playerCell);
  placePlayer(state, playerCell, 0.9, -0.3);
  clampCamera(state, gateXY.x - 6.9, gateXY.y - 4.4);
  fillExploredTo(state, 78, (x, y) => (y - x) * 0.3, 6);
  fillExploredKeeping(state, 78, [gate.cell, playerCell]);

  // Thorn beds beside the gate corridor, guaranteed in frame.
  const visible = visibleCells(state);
  const thornSpots = visible.filter(
    (cell) => cell !== playerCell && cell !== gate.cell && cell !== maze.exit,
  );
  const nearGate = thornSpots
    .map((cell) => {
      const { x, y } = cellXY(maze, cell);
      return { cell, d: Math.abs(x - gateXY.x) + Math.abs(y - gateXY.y) };
    })
    .filter((spot) => spot.d >= 2 && spot.d <= 5)
    .sort((a, b) => a.d - b.d)
    .slice(0, 5);
  for (const spot of nearGate) maze.thorns.add(spot.cell);

  state.keysHeld = 1;
  for (const key of maze.keys) key.taken = true;
  state.compassT = 1.6;
  state.compassAge = 0.42;
  setRunStats(state, 245, 612, 9, 14);
  state.time = 31.7;
  return state;
}

// Dawn finish: gate open, beam bursting into orange sky, leaf confetti,
// keeper silhouetted at the gate, results panel over the visible maze
// with effort numbers that show a real run.
export function stageDawnShot(api) {
  const { state, loadLevel } = api;
  loadLevel(0);
  const maze = state.maze;
  walkTrailTo(state, maze.exit);
  placePlayer(state, maze.exit, 0.4, -0.9);
  state.player.moving = false;
  const exit = cellXY(maze, maze.exit);
  // Camera rises above the hedge top so dawn sky fills the upper frame
  // and the keeper stands visible at the open gate beside the panel.
  clampCamera(state, exit.x - 13.4, exit.y - 3.4, -1.5);
  fillExploredTo(state, 90, (x, y) => (y - x) * 0.3, 6);

  state.finished = true;
  state.timerRunning = false;
  state.dawnT = 1.35;
  setRunStats(state, 167, 312, 7, 38);
  state.timerRunning = false;
  state.finalScore = 6420;
  state.finalStars = 2;
  state.finalMapPct = 90;
  state.time = 44.1;
  return state;
}

export const SHOT_STAGERS = {
  cover: stageCoverShot,
  map: stageMapShot,
  thornwater: stageThornwaterShot,
  dawn: stageDawnShot,
};
