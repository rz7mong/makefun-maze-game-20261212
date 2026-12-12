// The keeper's tools: chalk marks for tried dead ends, a compass pulse
// that points at the exit for a time penalty, and the draining oil.
import { cellIndex } from "./maze.js";
import { playChalkScratch, playCompassPulse } from "./audio.js";

export const MAX_CHALK = 12;

// C: a big white chalk cross on the current cell (or on a clicked fog
// cell). Visible in the hedge and on the parchment map. Oldest fades
// when a thirteenth mark is dropped.
export function dropChalkMark(state, cell) {
  const target = cell !== undefined
    ? cell
    : cellIndex(state.maze, Math.floor(state.player.x), Math.floor(state.player.y));
  const existing = state.chalk.indexOf(target);
  if (existing >= 0) {
    state.chalk.splice(existing, 1);
    playChalkScratch();
    return target;
  }
  state.chalk.push(target);
  while (state.chalk.length > MAX_CHALK) state.chalk.shift();
  playChalkScratch();
  return target;
}

// Q: a wave rings out from the keeper and a bold arrow points at the
// exit gate for two seconds. Emergency help costs +5 seconds of run time.
export function pulseCompassToExit(state) {
  if (state.finished) return false;
  state.elapsed += 5;
  state.compassT = 2;
  state.compassAge = 0;
  state.message = "COMPASS +5s";
  state.messageT = 1.6;
  playCompassPulse();
  return true;
}

// Oil drains over roughly 150 seconds of walking; thorn beds leak more.
// At zero the lantern gutters to a small radius and scoring stops, but
// the run can still be finished, badly.
export function spendLanternOil(state, dt, inThorns) {
  if (!state.timerRunning || state.finished) return;
  const drain = (100 / 150) * dt + (inThorns ? 2.4 * dt : 0);
  state.oil = Math.max(0, state.oil - drain);
  if (state.oil <= 0 && !state.oilDryWarned) {
    state.oilDryWarned = true;
    state.message = "OIL EMPTY - FIND A BOTTLE";
    state.messageT = 2.4;
  }
}

export function oilSegments(state) {
  return Math.round((state.oil / 100) * 5);
}
