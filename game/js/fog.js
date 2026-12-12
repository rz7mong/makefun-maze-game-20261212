// Fog of war: the lantern reveals cells around the keeper, explored cells
// stay on the parchment map forever, and a flare buys a wider look with oil.
import { cellXY } from "./maze.js";
import { playFlareWhoosh } from "./audio.js";

// Current sight radius in cells. A flare widens it briefly; an empty
// lantern shrinks it to a guttering 1.5 cells but never ends the run.
export function lanternRadius(state) {
  let radius = state.level.lantern;
  if (state.oil <= 0) radius = Math.min(radius, 1.5);
  if (state.flareT > 0) radius += 3 * Math.min(1, state.flareT / 0.25);
  return radius;
}

// Mark every cell inside the lantern circle as explored, permanently.
// The map percentage is explored cells over the whole maze.
export function revealMapAsYouWalk(state) {
  const radius = lanternRadius(state);
  const px = state.player.x;
  const py = state.player.y;
  const x0 = Math.max(0, Math.floor(px - radius - 1));
  const x1 = Math.min(state.maze.cols - 1, Math.ceil(px + radius + 1));
  const y0 = Math.max(0, Math.floor(py - radius - 1));
  const y1 = Math.min(state.maze.rows - 1, Math.ceil(py + radius + 1));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - px;
      const dy = y + 0.5 - py;
      if (dx * dx + dy * dy <= radius * radius) {
        state.explored.add(y * state.maze.cols + x);
      }
    }
  }
}

export function exploredPercent(state) {
  const total = state.maze.cols * state.maze.rows;
  return Math.round((state.explored.size / total) * 100);
}

export function isExplored(state, index) {
  return state.explored.has(index);
}

// SPACE: a burst of lantern light, +3 cells of sight for 1.2 seconds,
// revealing the map in that ring. Costs 12% oil; at zero oil it fizzles.
export function flareLantern(state) {
  if (state.finished || state.flareT > 0.35) return false;
  if (state.oil <= 0) {
    state.message = "THE LANTERN IS DRY";
    state.messageT = 1.6;
    return false;
  }
  state.oil = Math.max(0, state.oil - 12);
  state.flareT = 1.2;
  state.flareAge = 0;
  revealMapAsYouWalk(state);
  playFlareWhoosh();
  return true;
}

// Distance in cells from the keeper to a cell centre, for fog shading.
export function distanceToCell(state, index) {
  const { x, y } = cellXY(state.maze, index);
  const dx = x + 0.5 - state.player.x;
  const dy = y + 0.5 - state.player.y;
  return Math.sqrt(dx * dx + dy * dy);
}
