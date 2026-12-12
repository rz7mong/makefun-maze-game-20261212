// The parchment map that fills as you walk: explored hedge in colour,
// slate fog where you have not been, a gold dashed route trail, the red
// keeper dot, the gold exit star, chalk, keys and gates. Always on the
// right of the playfield, and full-screen on M.
import { WALL_N, WALL_W, cellIndex, cellXY } from "./maze.js";
import { exploredPercent } from "./fog.js";
import { VIEW, drawStar, drawChalkCross, drawKeyIcon } from "./render.js";

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function parchmentPanel(ctx, x, y, w, h) {
  ctx.fillStyle = "#efe0bc";
  roundedRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = "#b99a5e";
  ctx.lineWidth = 3;
  roundedRect(ctx, x + 4, y + 4, w - 8, h - 8, 9);
  ctx.stroke();
  ctx.strokeStyle = "rgba(150,116,62,0.35)";
  ctx.lineWidth = 1.5;
  roundedRect(ctx, x + 11, y + 11, w - 22, h - 22, 7);
  ctx.stroke();
}

// Geometry of the drawn maze inside a map rectangle, shared by drawing
// and by click-to-walk on the map.
export function mapGeometry(state, rect) {
  // The parchment drawing stretches to fill its panel, like a hand-drawn
  // map that uses the whole sheet; icons keep the smaller axis as size.
  const sx = rect.w / state.maze.cols;
  const sy = rect.h / state.maze.rows;
  return {
    sx, sy,
    scale: Math.min(sx, sy),
    x: rect.x,
    y: rect.y,
    w: rect.w,
    h: rect.h,
  };
}

export function sideMapRect() {
  return { x: VIEW.mapX + 22, y: VIEW.mapY + 74, w: VIEW.mapW - 44, h: VIEW.mapH - 150 };
}

export function fullMapRect() {
  return { x: 90, y: 142, w: 1100, h: 462 };
}

export function mapPointToCell(state, pointX, pointY, full) {
  const geo = mapGeometry(state, full ? fullMapRect() : sideMapRect());
  const cx = Math.floor((pointX - geo.x) / geo.sx);
  const cy = Math.floor((pointY - geo.y) / geo.sy);
  if (cx < 0 || cy < 0 || cx >= state.maze.cols || cy >= state.maze.rows) return null;
  return cellIndex(state.maze, cx, cy);
}

// Draw the maze itself onto parchment at any size.
function drawParchmentMaze(ctx, state, rect, detailed) {
  const maze = state.maze;
  const theme = state.level.theme;
  const geo = mapGeometry(state, rect);
  const s = geo.scale;
  const cellW = geo.sx;
  const cellH = geo.sy;

  ctx.fillStyle = "#e6d3a4";
  ctx.fillRect(geo.x - 6, geo.y - 6, geo.w + 12, geo.h + 12);

  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const index = cellIndex(maze, x, y);
      const px = geo.x + x * cellW;
      const py = geo.y + y * cellH;
      if (state.explored.has(index)) {
        ctx.fillStyle = (x + y) % 2 === 0 ? theme.floor : theme.floorShade;
      } else {
        ctx.fillStyle = "#5a6a72";
      }
      ctx.fillRect(px, py, cellW + 0.6, cellH + 0.6);
    }
  }

  // Hedge walls only where explored: the map honestly shows what is known.
  ctx.strokeStyle = theme.wall;
  ctx.lineWidth = Math.max(2.2, s * 0.3);
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const index = cellIndex(maze, x, y);
      if (!state.explored.has(index)) continue;
      const walls = maze.walls[index];
      const px = geo.x + x * cellW;
      const py = geo.y + y * cellH;
      if (walls & WALL_N) { ctx.moveTo(px, py); ctx.lineTo(px + cellW, py); }
      if (walls & WALL_W) { ctx.moveTo(px, py); ctx.lineTo(px, py + cellH); }
      if (y === maze.rows - 1) { ctx.moveTo(px, py + cellH); ctx.lineTo(px + cellW, py + cellH); }
      if (x === maze.cols - 1) { ctx.moveTo(px + cellW, py); ctx.lineTo(px + cellW, py + cellH); }
    }
  }
  ctx.stroke();

  drawRouteTrail(ctx, state, geo);

  // Start flag.
  const start = cellXY(maze, maze.start);
  const flagX = geo.x + (start.x + 0.5) * cellW;
  const flagY = geo.y + (start.y + 0.5) * cellH;
  ctx.strokeStyle = "#22303a";
  ctx.lineWidth = Math.max(2, s * 0.14);
  ctx.beginPath();
  ctx.moveTo(flagX, flagY + s * 0.42);
  ctx.lineTo(flagX, flagY - s * 0.5);
  ctx.stroke();
  ctx.fillStyle = "#1e6b5e";
  ctx.beginPath();
  ctx.moveTo(flagX, flagY - s * 0.5);
  ctx.lineTo(flagX + s * 0.62, flagY - s * 0.32);
  ctx.lineTo(flagX, flagY - s * 0.14);
  ctx.closePath();
  ctx.fill();

  for (const index of state.chalk) {
    const { x, y } = cellXY(maze, index);
    drawChalkCross(
      ctx,
      geo.x + (x + 0.5) * cellW,
      geo.y + (y + 0.5) * cellH,
      Math.max(13, s * 0.95),
      0.95,
    );
    // Chalk needs a dark edge to read on cream parchment.
    ctx.save();
    ctx.strokeStyle = "rgba(34,48,58,0.55)";
    ctx.lineWidth = 1.6;
    const c = Math.max(13, s * 0.95) / 2;
    const cxp = geo.x + (x + 0.5) * cellW;
    const cyp = geo.y + (y + 0.5) * cellH;
    ctx.beginPath();
    ctx.moveTo(cxp - c, cyp - c + 3);
    ctx.lineTo(cxp + c, cyp + c + 3);
    ctx.moveTo(cxp + c, cyp - c + 3);
    ctx.lineTo(cxp - c, cyp + c + 3);
    ctx.stroke();
    ctx.restore();
  }

  for (const key of maze.keys) {
    if (key.taken || !state.explored.has(key.cell)) continue;
    const { x, y } = cellXY(maze, key.cell);
    drawKeyIcon(ctx, geo.x + (x + 0.5) * cellW, geo.y + (y + 0.5) * cellH, Math.max(22, s * 1.5), true);
  }
  for (const gate of maze.gates) {
    if (!state.explored.has(gate.cell)) continue;
    const { x, y } = cellXY(maze, gate.cell);
    const gx = geo.x + (x + 0.5) * cellW;
    const gy = geo.y + (y + 0.5) * cellH;
    ctx.fillStyle = gate.open ? "#7a8a94" : "#46525e";
    const gw = Math.max(15, s * 1.05);
    ctx.fillRect(gx - gw / 2, gy - gw * 0.62, gw, gw * 1.24);
    if (!gate.open) {
      ctx.fillStyle = "#e8a24c";
      ctx.beginPath();
      ctx.arc(gx, gy, Math.max(5, s * 0.3), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Exit star: the beam is known from the start, so the star always shows.
  const exit = cellXY(maze, maze.exit);
  const ex = geo.x + (exit.x + 0.5) * cellW;
  const ey = geo.y + (exit.y + 0.5) * cellH;
  ctx.fillStyle = "rgba(255,213,74,0.4)";
  ctx.beginPath();
  ctx.arc(ex, ey, Math.max(15, s * 1.05), 0, Math.PI * 2);
  ctx.fill();
  drawStar(ctx, ex, ey, Math.max(12, s * 0.85), "#f2b81e");
  if (detailed) {
    ctx.fillStyle = "#6a4a08";
    ctx.font = "900 21px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const labelY = Math.max(rect.y + 16, ey - Math.max(24, s * 1.5));
    ctx.fillText("EXIT", ex, labelY);
  }

  // The keeper: pulsing red dot with a white ring.
  const px = geo.x + state.player.x * cellW;
  const py = geo.y + state.player.y * cellH;
  const pulse = 1 + 0.22 * Math.sin(state.time * 5);
  ctx.fillStyle = "rgba(200,67,43,0.35)";
  ctx.beginPath();
  ctx.arc(px, py, Math.max(13, s * 0.95) * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c8432b";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(8, s * 0.58), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  return geo;
}

// The gold dashed trail of everywhere the keeper has walked.
export function drawRouteTrail(ctx, state, geo) {
  if (state.trail.length < 2) return;
  ctx.save();
  ctx.strokeStyle = "#d99a16";
  ctx.lineWidth = Math.max(3, geo.scale * 0.24);
  ctx.setLineDash([geo.scale * 0.55, geo.scale * 0.4]);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  state.trail.forEach((index, i) => {
    const { x, y } = cellXY(state.maze, index);
    const px = geo.x + (x + 0.5) * geo.sx;
    const py = geo.y + (y + 0.5) * geo.sy;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.restore();
}

// Right-hand parchment panel, always visible during a run.
export function drawFillingParchmentMap(ctx, state) {
  parchmentPanel(ctx, VIEW.mapX, VIEW.mapY, VIEW.mapW, VIEW.mapH);
  ctx.save();
  ctx.fillStyle = "#22303a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 30px Georgia, serif";
  ctx.fillText("MAP " + exploredPercent(state) + "%", VIEW.mapX + VIEW.mapW / 2, VIEW.mapY + 34);
  ctx.font = "700 19px Georgia, serif";
  ctx.fillStyle = "#5a4a2c";
  ctx.fillText(state.level.name.toUpperCase(), VIEW.mapX + VIEW.mapW / 2, VIEW.mapY + 60);
  ctx.restore();

  drawParchmentMaze(ctx, state, sideMapRect(), false);

  ctx.save();
  ctx.fillStyle = "#22303a";
  ctx.font = "700 19px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const ly = VIEW.mapY + VIEW.mapH - 34;
  drawStar(ctx, VIEW.mapX + 58, ly, 11, "#f2b81e");
  ctx.fillText("EXIT", VIEW.mapX + 102, ly);
  ctx.fillStyle = "#c8432b";
  ctx.beginPath();
  ctx.arc(VIEW.mapX + 168, ly, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#22303a";
  ctx.fillText("YOU", VIEW.mapX + 204, ly);
  ctx.fillStyle = "#5a6a72";
  ctx.fillRect(VIEW.mapX + 248, ly - 9, 18, 18);
  ctx.fillStyle = "#22303a";
  ctx.fillText("FOG", VIEW.mapX + 296, ly);
  ctx.restore();
}

// M / Tab: the parchment map takes the whole frame under the HUD, with a
// title, a legend, and the same filling maze at reading size.
export function drawFullMapOverlay(ctx, state) {
  ctx.save();
  ctx.fillStyle = "#e9d8ae";
  ctx.fillRect(0, VIEW.hudH, VIEW.width, VIEW.height - VIEW.hudH);
  parchmentPanel(ctx, 24, VIEW.hudH + 14, VIEW.width - 48, VIEW.height - VIEW.hudH - 28);

  ctx.fillStyle = "#22303a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 42px Georgia, serif";
  const title = state.level.name.toUpperCase() + " — MAP " + exploredPercent(state) + "%";
  ctx.fillText(title, VIEW.width / 2, VIEW.hudH + 58);

  drawParchmentMaze(ctx, state, fullMapRect(), true);

  const ly = VIEW.height - 84;
  ctx.font = "800 23px Georgia, serif";
  ctx.fillStyle = "#22303a";
  const items = [
    { x: 210, label: "EXIT" },
    { x: 400, label: "YOU" },
    { x: 570, label: "KEY" },
    { x: 750, label: "CHALK" },
    { x: 990, label: "UNEXPLORED" },
  ];
  drawStar(ctx, items[0].x - 52, ly, 15, "#f2b81e");
  ctx.fillStyle = "#c8432b";
  ctx.beginPath();
  ctx.arc(items[1].x - 46, ly, 11, 0, Math.PI * 2);
  ctx.fill();
  drawKeyIcon(ctx, items[2].x - 48, ly, 34, true);
  drawChalkCross(ctx, items[3].x - 56, ly, 26);
  ctx.fillStyle = "#5a6a72";
  ctx.fillRect(items[4].x - 118, ly - 13, 26, 26);
  ctx.fillStyle = "#22303a";
  for (const item of items) ctx.fillText(item.label, item.x, ly);
  ctx.restore();
}
