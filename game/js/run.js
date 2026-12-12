// One timed, counted run per maze: the clock starts on the first step,
// steps and wrong turns are counted, and the exit scores the run.
import { isDeadEnd } from "./maze.js";
import { exploredPercent } from "./fog.js";
import { playDawnFanfare, playGateRumble } from "./audio.js";

// The run clock: idle at the start gate, running from the first step.
export function startRunTimer(state) {
  if (!state.timerRunning && !state.finished) {
    state.timerRunning = true;
  }
}

export function tickRunTimer(state, dt) {
  if (state.timerRunning && !state.finished) state.elapsed += dt;
}

export function formatRunTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return mm + ":" + ss;
}

// Every newly entered cell is a step. Entering a dead end that holds no
// key and is not the exit is a wrong turn, and wrong turns cost score.
export function countStepsAndWrongTurns(state, enteredCell) {
  state.steps += 1;
  state.trail.push(enteredCell);
  const holdsKey = state.maze.keys.some((k) => k.cell === enteredCell && !k.taken);
  if (
    enteredCell !== state.maze.exit &&
    enteredCell !== state.maze.start &&
    !holdsKey &&
    isDeadEnd(state.maze, enteredCell)
  ) {
    state.wrongTurns += 1;
  }
}

// Score rewards a fast, clean, well-mapped run with oil to spare.
export function scoreFinishedRun(state) {
  const mapPct = exploredPercent(state);
  const raw =
    10000 -
    25 * Math.floor(state.elapsed) -
    4 * state.steps -
    150 * state.wrongTurns +
    20 * mapPct +
    Math.round(state.oil) * 10;
  const score = Math.max(0, raw);
  const par = 3200 + state.levelIndex * 500;
  const stars = score >= par + 2600 ? 3 : score >= par + 900 ? 2 : 1;
  return { score, stars, mapPct };
}

// Stepping into the exit gate: the gate opens, the gold beam bursts into
// dawn, and the results panel lands over the still-visible maze.
export function finishRunAtExit(state) {
  if (state.finished) return;
  state.finished = true;
  state.timerRunning = false;
  state.dawnT = 0;
  state.route = [];
  const result = scoreFinishedRun(state);
  state.finalScore = result.score;
  state.finalStars = result.stars;
  state.finalMapPct = result.mapPct;
  playGateRumble();
  playDawnFanfare();
}

// Advance to the next named maze, or wrap back to the first after the
// Sunken Heart so the hedge can be walked again.
export function nextMaze(state, loadLevel) {
  const next = (state.levelIndex + 1) % 5;
  loadLevel(next);
  return next;
}
