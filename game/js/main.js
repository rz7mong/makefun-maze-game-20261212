// LANTERNFALL: The Sunken Hedge. Boot, the game loop, keyboard and mouse
// input, and level loading. The systems live in their own modules: maze
// generation, fog and the filling map, tools, the timed counted run,
// rendering, the parchment map, HUD, and synthetic audio.
import { MAZE_LEVELS, levelByIndex } from "./levels.js";
import { generateMaze, cellIndex, cellXY, insideMaze } from "./maze.js";
import { movePlayerSmoothly, walkClickedRoute, playerCell } from "./player.js";
import { revealMapAsYouWalk, flareLantern } from "./fog.js";
import { dropChalkMark, pulseCompassToExit, spendLanternOil } from "./tools.js";
import { tickRunTimer, nextMaze } from "./run.js";
import { VIEW, drawHedgeMaze, screenToWorld } from "./render.js";
import { drawFillingParchmentMap, drawFullMapOverlay, mapPointToCell } from "./minimap.js";
import { drawRunHud, drawToolBar, drawResultsPanel, drawNextMazeButton, drawTitleGate } from "./hud.js";
import { ensureAudio } from "./audio.js";
import { SHOT_STAGERS } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const state = {
  levelIndex: 0,
  level: MAZE_LEVELS[0],
  maze: null,
  player: {
    x: 0.5, y: 0.5, faceX: 1, faceY: 0,
    lean: 0, moving: false, walkPhase: 0, lastStepPhase: 0,
  },
  explored: new Set(),
  trail: [],
  chalk: [],
  route: [],
  keysHeld: 0,
  oil: 100,
  oilDryWarned: false,
  elapsed: 0,
  steps: 0,
  wrongTurns: 0,
  timerRunning: false,
  finished: false,
  finalScore: 0,
  finalStars: 0,
  finalMapPct: 0,
  flareT: 0,
  flareAge: 0,
  compassT: 0,
  compassAge: 0,
  dawnT: 0,
  bumpT: 0,
  shakeT: 0,
  lastBumpAt: -10,
  lastCell: -1,
  message: "",
  messageT: 0,
  camX: 0,
  camY: 0,
  camLocked: false,
  fullMap: false,
  title: true,
  time: 0,
  nextButton: null,
  frozen: false,
};

const keysDown = new Set();

// Load a named maze fresh: same seed every time, so R and retries grow
// the identical hedge and only the keeper's route changes.
export function loadLevel(index) {
  state.levelIndex = index;
  state.level = levelByIndex(index);
  state.maze = generateMaze(state.level);
  const start = cellXY(state.maze, state.maze.start);
  state.player.x = start.x + 0.5;
  state.player.y = start.y + 0.5;
  state.player.faceX = 1;
  state.player.faceY = 0;
  state.player.lean = 0;
  state.player.moving = false;
  state.player.walkPhase = 0;
  state.player.lastStepPhase = 0;
  state.explored = new Set();
  state.trail = [state.maze.start];
  state.chalk = [];
  state.route = [];
  state.keysHeld = 0;
  state.oil = 100;
  state.oilDryWarned = false;
  state.elapsed = 0;
  state.steps = 0;
  state.wrongTurns = 0;
  state.timerRunning = false;
  state.finished = false;
  state.finalScore = 0;
  state.finalStars = 0;
  state.finalMapPct = 0;
  state.flareT = 0;
  state.flareAge = 0;
  state.compassT = 0;
  state.compassAge = 0;
  state.dawnT = 0;
  state.bumpT = 0;
  state.shakeT = 0;
  state.lastCell = state.maze.start;
  state.message = "";
  state.messageT = 0;
  state.fullMap = false;
  state.camLocked = false;
  snapCameraToPlayer();
  revealMapAsYouWalk(state);
  return state;
}

function snapCameraToPlayer() {
  const viewCols = VIEW.playW / VIEW.cell;
  const viewRows = VIEW.playH / VIEW.cell;
  state.camX = clamp(state.player.x - viewCols / 2, 0, Math.max(0, state.maze.cols - viewCols));
  state.camY = clamp(state.player.y - viewRows / 2, 0, Math.max(0, state.maze.rows - viewRows));
}

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

function readMoveInput() {
  let x = 0;
  let y = 0;
  if (keysDown.has("a") || keysDown.has("arrowleft")) x -= 1;
  if (keysDown.has("d") || keysDown.has("arrowright")) x += 1;
  if (keysDown.has("w") || keysDown.has("arrowup")) y -= 1;
  if (keysDown.has("s") || keysDown.has("arrowdown")) y += 1;
  return { x, y };
}

function updateGame(dt) {
  state.time += dt;
  if (state.messageT > 0) state.messageT -= dt;
  if (state.bumpT > 0) state.bumpT -= dt;
  if (state.shakeT > 0) state.shakeT -= dt;
  if (state.flareT > 0) {
    state.flareT -= dt;
    state.flareAge += dt;
    revealMapAsYouWalk(state);
  }
  if (state.compassT > 0) {
    state.compassT -= dt;
    state.compassAge += dt;
  }
  if (state.finished) {
    state.dawnT += dt;
    return;
  }
  if (state.title || state.fullMap) return;

  tickRunTimer(state, dt);
  movePlayerSmoothly(state, dt, readMoveInput());
  spendLanternOil(state, dt, state.maze.thorns.has(playerCell(state)));

  if (!state.camLocked) {
    const viewCols = VIEW.playW / VIEW.cell;
    const viewRows = VIEW.playH / VIEW.cell;
    const targetX = clamp(state.player.x - viewCols / 2, 0, Math.max(0, state.maze.cols - viewCols));
    const targetY = clamp(state.player.y - viewRows / 2, 0, Math.max(0, state.maze.rows - viewRows));
    const follow = Math.min(1, dt * 7);
    state.camX += (targetX - state.camX) * follow;
    state.camY += (targetY - state.camY) * follow;
  }
}

function drawGame() {
  ctx.fillStyle = "#071d1c";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (state.fullMap) {
    drawFullMapOverlay(ctx, state);
  } else {
    drawHedgeMaze(ctx, state);
    drawFillingParchmentMap(ctx, state);
    if (state.finished) {
      drawResultsPanel(ctx, state);
      state.nextButton = drawNextMazeButton(ctx, state);
    } else {
      state.nextButton = null;
    }
  }
  // HUD last (above the hedge) so the OIL LOW banner overlays the maze.
  drawRunHud(ctx, state);
  drawToolBar(ctx, state);
  if (state.title) drawTitleGate(ctx, state);
}

let lastTimestamp = 0;

// The frame loop: fixed-step-ish updates with a clamped delta so a
// background tab never teleports the keeper through a hedge.
export function gameLoop(timestamp) {
  const dt = Math.min(0.05, Math.max(0, (timestamp - lastTimestamp) / 1000 || 0.016));
  lastTimestamp = timestamp;
  if (!state.frozen) updateGame(dt);
  drawGame();
  requestAnimationFrame(gameLoop);
}

function startFromTitle() {
  if (!state.title) return false;
  state.title = false;
  ensureAudio();
  return true;
}

function onKeyDown(event) {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "tab"].includes(key)) {
    event.preventDefault();
  }
  if (event.repeat) {
    keysDown.add(key);
    return;
  }
  keysDown.add(key);
  ensureAudio();

  if (state.title) {
    if (key === "enter" || key === " ") startFromTitle();
    return;
  }
  if (key === "m" || key === "tab") {
    state.fullMap = !state.fullMap;
    return;
  }
  if (state.fullMap) return;
  if (key === " ") flareLantern(state);
  else if (key === "c") dropChalkMark(state);
  else if (key === "q") pulseCompassToExit(state);
  else if (key === "r") loadLevel(state.levelIndex);
  else if (key === "enter" && state.finished) nextMaze(state, loadLevel);
}

function onKeyUp(event) {
  keysDown.delete(event.key.toLowerCase());
}

// Mouse: click an explored cell (hedge or parchment) to walk the revealed
// route there; click fog to chalk it for later. Title and results first.
function onPointerDown(event) {
  ensureAudio();
  const rect = canvas.getBoundingClientRect();
  const sx = ((event.clientX - rect.left) / rect.width) * VIEW.width;
  const sy = ((event.clientY - rect.top) / rect.height) * VIEW.height;

  if (startFromTitle()) return;

  if (state.finished && state.nextButton) {
    const b = state.nextButton;
    if (sx >= b.x && sx <= b.x + b.w && sy >= b.y && sy <= b.y + b.h) {
      nextMaze(state, loadLevel);
      return;
    }
  }

  if (state.fullMap) {
    const cell = mapPointToCell(state, sx, sy, true);
    if (cell !== null && walkClickedRoute(state, cell)) state.fullMap = false;
    else if (cell !== null) dropChalkMark(state, cell);
    return;
  }

  if (sx >= VIEW.mapX && sx <= VIEW.mapX + VIEW.mapW &&
      sy >= VIEW.mapY && sy <= VIEW.mapY + VIEW.mapH) {
    const cell = mapPointToCell(state, sx, sy, false);
    if (cell !== null && !walkClickedRoute(state, cell)) dropChalkMark(state, cell);
    return;
  }

  if (sx >= VIEW.playX && sx <= VIEW.playX + VIEW.playW &&
      sy >= VIEW.playY && sy <= VIEW.playY + VIEW.playH) {
    const world = screenToWorld(state, sx, sy);
    const cx = Math.floor(world.x);
    const cy = Math.floor(world.y);
    if (!insideMaze(state.maze, cx, cy)) return;
    const cell = cellIndex(state.maze, cx, cy);
    if (!walkClickedRoute(state, cell)) dropChalkMark(state, cell);
  }
}

// Boot: level one behind the title gate, or a frozen staged screenshot
// state when ?shot=cover|map|thornwater|dawn asks for one.
export function bootLanternfall() {
  loadLevel(0);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get("shot");
  if (shot && SHOT_STAGERS[shot]) {
    state.title = false;
    SHOT_STAGERS[shot]({ state, loadLevel });
    state.frozen = true;
  }
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  canvas.addEventListener("pointerdown", onPointerDown);
  requestAnimationFrame(gameLoop);
}

// Small debug/test hook: lets scripted playthroughs drive real systems
// (movement keys still go through the same handlers a player uses).
window.__lanternfall = {
  state,
  loadLevel,
  flare: () => flareLantern(state),
  chalk: () => dropChalkMark(state),
  compass: () => pulseCompassToExit(state),
  walkTo: (cell) => walkClickedRoute(state, cell),
  playerCell: () => playerCell(state),
  start: () => startFromTitle(),
  next: () => nextMaze(state, loadLevel),
  version: "lanternfall-1",
};

bootLanternfall();
