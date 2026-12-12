// Keeper movement: smooth WASD/arrows at 4.2 cells per second with an
// instant answer, a squash-and-shake wall bump, and click-to-walk routes
// along the shortest revealed path.
import {
  WALL_N, WALL_E, WALL_S, WALL_W,
  bfsPath, cellIndex, cellXY, insideMaze,
} from "./maze.js";
import { startRunTimer, countStepsAndWrongTurns, finishRunAtExit } from "./run.js";
import { revealMapAsYouWalk } from "./fog.js";
import {
  playLeafSteps, playWallBump, playKeyPickup, playOilPickup,
  playGateRumble, playLockedGate,
} from "./audio.js";

export const PLAYER_SPEED = 4.2;
const PLAYER_RADIUS = 0.3;

export function playerCell(state) {
  return cellIndex(
    state.maze,
    Math.max(0, Math.min(state.maze.cols - 1, Math.floor(state.player.x))),
    Math.max(0, Math.min(state.maze.rows - 1, Math.floor(state.player.y))),
  );
}

function lockedGateAt(state, index) {
  return state.maze.gates.find((g) => g.cell === index && !g.open) || null;
}

// Is the keeper's circle clear of every wall segment near (x, y)?
// Walls are the cell edges; a locked gate blocks its whole cell unless
// the keeper carries a key, which opens it on contact.
function positionClear(state, x, y) {
  const maze = state.maze;
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  for (let gy = cy - 1; gy <= cy + 1; gy++) {
    for (let gx = cx - 1; gx <= cx + 1; gx++) {
      if (!insideMaze(maze, gx, gy)) {
        // The outer hedge is solid.
        if (x < PLAYER_RADIUS || y < PLAYER_RADIUS ||
            x > maze.cols - PLAYER_RADIUS || y > maze.rows - PLAYER_RADIUS) {
          return false;
        }
        continue;
      }
      const index = cellIndex(maze, gx, gy);
      if (lockedGateAt(state, index) && state.keysHeld === 0) {
        if (x > gx - PLAYER_RADIUS && x < gx + 1 + PLAYER_RADIUS &&
            y > gy - PLAYER_RADIUS && y < gy + 1 + PLAYER_RADIUS) {
          return false;
        }
      }
      const walls = maze.walls[index];
      if (walls & WALL_N && segmentNear(x, y, gx, gy, gx + 1, gy)) return false;
      if (walls & WALL_S && segmentNear(x, y, gx, gy + 1, gx + 1, gy + 1)) return false;
      if (walls & WALL_W && segmentNear(x, y, gx, gy, gx, gy + 1)) return false;
      if (walls & WALL_E && segmentNear(x, y, gx + 1, gy, gx + 1, gy + 1)) return false;
    }
  }
  return true;
}

function segmentNear(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const nearX = ax + t * dx;
  const nearY = ay + t * dy;
  const distX = px - nearX;
  const distY = py - nearY;
  return distX * distX + distY * distY < PLAYER_RADIUS * PLAYER_RADIUS;
}

// Hitting a hedge: a small squash, a leafy thud, a 2px shake, so a dead
// end can be felt coming before it is fully seen.
export function bumpIntoWall(state) {
  const now = state.time;
  if (now - state.lastBumpAt < 0.28) return;
  state.lastBumpAt = now;
  state.bumpT = 0.22;
  state.shakeT = 0.18;
  playWallBump();
  const ahead = aheadCell(state);
  if (ahead !== null && lockedGateAt(state, ahead) && state.keysHeld === 0) {
    state.message = "LOCKED - FIND THE COPPER KEY";
    state.messageT = 1.8;
    playLockedGate();
  }
}

function aheadCell(state) {
  const fx = Math.floor(state.player.x + state.player.faceX * 0.8);
  const fy = Math.floor(state.player.y + state.player.faceY * 0.8);
  if (!insideMaze(state.maze, fx, fy)) return null;
  return cellIndex(state.maze, fx, fy);
}

// One frame of movement: keyboard vector or the next click-route waypoint,
// thorn beds halve the pace, and entering a cell counts the run.
export function movePlayerSmoothly(state, dt, input) {
  const player = state.player;
  let vx = input.x;
  let vy = input.y;

  if ((vx !== 0 || vy !== 0)) {
    state.route = [];
  } else if (state.route.length > 0) {
    const target = state.route[0];
    const { x, y } = cellXY(state.maze, target);
    const dx = x + 0.5 - player.x;
    const dy = y + 0.5 - player.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 0.08) {
      state.route.shift();
    } else {
      vx = dx / dist;
      vy = dy / dist;
    }
  }

  const moving = vx !== 0 || vy !== 0;
  player.moving = moving;
  if (!moving || state.finished) {
    player.lean *= Math.pow(0.001, dt);
    return;
  }

  const length = Math.sqrt(vx * vx + vy * vy) || 1;
  vx /= length;
  vy /= length;
  player.faceX = vx;
  player.faceY = vy;
  player.lean = Math.min(1, player.lean + dt * 6);

  const inThorns = state.maze.thorns.has(playerCell(state));
  const speed = PLAYER_SPEED * (inThorns ? 0.5 : 1);
  const stepX = vx * speed * dt;
  const stepY = vy * speed * dt;

  let moved = false;
  if (stepX !== 0 && positionClear(state, player.x + stepX, player.y)) {
    player.x += stepX;
    moved = true;
  }
  if (stepY !== 0 && positionClear(state, player.x, player.y + stepY)) {
    player.y += stepY;
    moved = true;
  }
  if (!moved) {
    bumpIntoWall(state);
    state.route = [];
    return;
  }

  startRunTimer(state);
  player.walkPhase += dt * speed * 2.4;
  if (player.walkPhase - player.lastStepPhase > 0.9) {
    player.lastStepPhase = player.walkPhase;
    playLeafSteps();
  }
  enterCurrentCell(state);
}

// Cell-entry bookkeeping: steps, wrong turns, pickups, gates, the exit.
export function enterCurrentCell(state) {
  const cell = playerCell(state);
  if (cell === state.lastCell) {
    revealMapAsYouWalk(state);
    return;
  }
  state.lastCell = cell;
  countStepsAndWrongTurns(state, cell);
  revealMapAsYouWalk(state);

  for (const key of state.maze.keys) {
    if (!key.taken && key.cell === cell) {
      key.taken = true;
      state.keysHeld += 1;
      state.message = "COPPER KEY TAKEN";
      state.messageT = 1.8;
      playKeyPickup();
    }
  }
  for (const bottle of state.maze.oilBottles) {
    if (!bottle.taken && bottle.cell === cell) {
      bottle.taken = true;
      state.oil = Math.min(100, state.oil + 35);
      state.oilDryWarned = state.oil <= 0;
      state.message = "OIL +35";
      state.messageT = 1.6;
      playOilPickup();
    }
  }
  const gate = lockedGateAt(state, cell);
  if (gate && state.keysHeld > 0) {
    gate.open = true;
    state.keysHeld -= 1;
    state.message = "THE GATE GRINDS OPEN";
    state.messageT = 2;
    playGateRumble();
  }
  if (cell === state.maze.exit) {
    finishRunAtExit(state);
  }
}

// Clicking an explored cell walks the shortest revealed route to it.
// Unexplored cells cannot be routed to; the caller chalks them instead.
export function walkClickedRoute(state, targetCell) {
  if (state.finished) return false;
  if (!state.explored.has(targetCell)) return false;
  const from = playerCell(state);
  const path = bfsPath(state.maze, from, targetCell, (index) => {
    if (!state.explored.has(index)) return false;
    if (lockedGateAt(state, index) && state.keysHeld === 0) return false;
    return true;
  });
  if (!path || path.length < 2) return false;
  state.route = path.slice(1);
  return true;
}
