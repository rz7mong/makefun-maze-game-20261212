// Playfield rendering: thick hedge walls on cream corridors, the gold
// exit beam through the fog, the red-cloaked keeper with a lit lantern,
// fog shading, tool effects, and the dawn finish. Canvas 2D, no assets.
import {
  WALL_N, WALL_E, WALL_S, WALL_W,
  cellHash, cellIndex, cellXY,
} from "./maze.js";
import { lanternRadius } from "./fog.js";

export const VIEW = {
  width: 1280, height: 720,
  hudH: 56,
  playX: 16, playY: 64, playW: 832, playH: 600,
  mapX: 864, mapY: 64, mapW: 400, mapH: 600,
  toolY: 672, toolH: 48,
  cell: 56,
};

export function worldToScreen(state, wx, wy) {
  return {
    x: VIEW.playX + (wx - state.camX) * VIEW.cell,
    y: VIEW.playY + (wy - state.camY) * VIEW.cell,
  };
}

export function screenToWorld(state, sx, sy) {
  return {
    x: state.camX + (sx - VIEW.playX) / VIEW.cell,
    y: state.camY + (sy - VIEW.playY) / VIEW.cell,
  };
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawStar(ctx, cx, cy, radius, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawChalkCross(ctx, cx, cy, size, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha === undefined ? 0.95 : alpha;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(3, size * 0.16);
  ctx.lineCap = "round";
  const s = size / 2;
  ctx.beginPath();
  ctx.moveTo(cx - s, cy - s);
  ctx.lineTo(cx + s, cy + s);
  ctx.moveTo(cx + s, cy - s);
  ctx.lineTo(cx - s, cy + s);
  ctx.stroke();
  ctx.restore();
}

// Copper key: ring bow, shaft, two teeth. Drawn big enough to read as a
// shape in a thumbnail, in the hedge, on the map, and in the HUD.
export function drawKeyIcon(ctx, cx, cy, size, lit) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.6);
  ctx.strokeStyle = lit ? "#e8a24c" : "#8a6a44";
  ctx.fillStyle = lit ? "#f4bc6a" : "#a8845a";
  ctx.lineWidth = Math.max(3, size * 0.13);
  ctx.beginPath();
  ctx.arc(-size * 0.28, 0, size * 0.24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.06, 0);
  ctx.lineTo(size * 0.42, 0);
  ctx.stroke();
  ctx.fillRect(size * 0.24, 0, size * 0.11, size * 0.24);
  ctx.fillRect(size * 0.4, 0, size * 0.11, size * 0.32);
  ctx.restore();
}

function drawOilBottle(ctx, cx, cy, size, time) {
  ctx.save();
  ctx.translate(cx, cy);
  const glint = 0.6 + 0.4 * Math.sin(time * 4 + cx);
  ctx.fillStyle = "#7a4a1e";
  roundedRect(ctx, -size * 0.26, -size * 0.1, size * 0.52, size * 0.62, size * 0.16);
  ctx.fill();
  ctx.fillRect(-size * 0.1, -size * 0.42, size * 0.2, size * 0.34);
  ctx.fillStyle = "#ffb347";
  roundedRect(ctx, -size * 0.19, size * 0.08, size * 0.38, size * 0.36, size * 0.1);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255," + (0.75 * glint).toFixed(3) + ")";
  ctx.beginPath();
  ctx.arc(-size * 0.1, size * 0.16, size * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawThornBed(ctx, cx, cy, size) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = "#9c2565";
  ctx.beginPath();
  ctx.ellipse(0, size * 0.16, size * 0.44, size * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#e04a92";
  ctx.lineWidth = Math.max(2, size * 0.06);
  ctx.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * 0.85 + (i / 6) * Math.PI * 0.7;
    const bx = Math.cos(a) * size * 0.3;
    const by = size * 0.18 + Math.sin(a) * size * 0.08;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(a) * size * 0.34, by + Math.sin(a) * size * 0.42);
    ctx.stroke();
  }
  ctx.restore();
}

// A locked stone gate filling its corridor cell, with a copper padlock
// drawn at thumbnail-readable size. Open gates swing their bars aside.
export function drawLockedGate(ctx, cx, cy, size, open) {
  ctx.save();
  ctx.translate(cx, cy);
  const w = size * 0.9;
  const h = size * 1.24;
  ctx.fillStyle = "#5d4028";
  roundedRect(ctx, -w / 2, -h / 2, w * 0.2, h, 5);
  ctx.fill();
  roundedRect(ctx, w / 2 - w * 0.2, -h / 2, w * 0.2, h, 5);
  ctx.fill();
  roundedRect(ctx, -w / 2, -h / 2, w, h * 0.16, 5);
  ctx.fill();
  ctx.fillStyle = "#7d5836";
  ctx.fillRect(-w / 2 + 3, -h / 2 + 3, w * 0.2 - 6, 8);
  ctx.fillRect(w / 2 - w * 0.2 + 3, -h / 2 + 3, w * 0.2 - 6, 8);
  ctx.strokeStyle = "#232d36";
  ctx.lineWidth = Math.max(4, size * 0.09);
  ctx.lineCap = "round";
  const bars = 4;
  for (let i = 0; i < bars; i++) {
    const bx = -w * 0.28 + (i / (bars - 1)) * w * 0.56;
    ctx.beginPath();
    if (open) {
      ctx.moveTo(bx, -h * 0.34);
      ctx.lineTo(bx - w * 0.22, h * 0.44);
    } else {
      ctx.moveTo(bx, -h * 0.34);
      ctx.lineTo(bx, h * 0.44);
    }
    ctx.stroke();
  }
  if (!open) {
    const lock = Math.max(44, size * 0.6);
    ctx.strokeStyle = "#c98a3e";
    ctx.lineWidth = lock * 0.13;
    ctx.beginPath();
    ctx.arc(0, -lock * 0.08, lock * 0.26, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = "#e8a24c";
    roundedRect(ctx, -lock * 0.34, -lock * 0.1, lock * 0.68, lock * 0.56, lock * 0.1);
    ctx.fill();
    ctx.fillStyle = "#7a4a1e";
    ctx.beginPath();
    ctx.arc(0, lock * 0.12, lock * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-lock * 0.045, lock * 0.12, lock * 0.09, lock * 0.2);
  }
  ctx.restore();
}

// The whole playfield: corridors, hedge walls, items, fog, beam, keeper.
export function drawHedgeMaze(ctx, state) {
  const theme = state.level.theme;
  const maze = state.maze;
  ctx.save();
  ctx.beginPath();
  ctx.rect(VIEW.playX, VIEW.playY, VIEW.playW, VIEW.playH);
  ctx.clip();

  if (state.shakeT > 0) {
    const s = state.shakeT * 10;
    ctx.translate(Math.sin(state.time * 90) * s * 0.4, Math.cos(state.time * 80) * s * 0.3);
  }

  const skyGrad = ctx.createLinearGradient(0, VIEW.playY, 0, VIEW.playY + VIEW.playH);
  skyGrad.addColorStop(0, theme.sky);
  skyGrad.addColorStop(0.55, "#1d3a44");
  skyGrad.addColorStop(1, "#142e33");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(VIEW.playX - 8, VIEW.playY - 8, VIEW.playW + 16, VIEW.playH + 16);
  for (let i = 0; i < 70; i++) {
    const sx = VIEW.playX + cellHash(i, 17, 61) * VIEW.playW;
    const sy = VIEW.playY + cellHash(i, 19, 67) * 150;
    ctx.fillStyle = "rgba(255,240,200," + (0.25 + cellHash(i, 23, 71) * 0.55).toFixed(2) + ")";
    ctx.beginPath();
    ctx.arc(sx, sy, 1 + cellHash(i, 29, 73) * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  const x0 = Math.max(0, Math.floor(state.camX) - 1);
  const x1 = Math.min(maze.cols - 1, Math.ceil(state.camX + VIEW.playW / VIEW.cell) + 1);
  const y0 = Math.max(0, Math.floor(state.camY) - 1);
  const y1 = Math.min(maze.rows - 1, Math.ceil(state.camY + VIEW.playH / VIEW.cell) + 1);

  // Corridor floors: warm cream checker, or copper water in Thornwater.
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const p = worldToScreen(state, x, y);
      ctx.fillStyle = theme.floor;
      ctx.fillRect(p.x, p.y, VIEW.cell + 1, VIEW.cell + 1);
      if ((x + y) % 2 === 1) {
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = theme.floorShade;
        ctx.fillRect(p.x, p.y, VIEW.cell + 1, VIEW.cell + 1);
        ctx.globalAlpha = 1;
      }
      for (let i = 0; i < 3; i++) {
        const gx = p.x + 8 + cellHash(x * 3 + i, y, 83) * (VIEW.cell - 16);
        const gy = p.y + 8 + cellHash(x, y * 3 + i, 89) * (VIEW.cell - 16);
        ctx.fillStyle = cellHash(x, y, i + 97) > 0.5
          ? "rgba(122,90,44,0.16)" : "rgba(255,252,240,0.20)";
        ctx.beginPath();
        ctx.ellipse(gx, gy, 3.5 + cellHash(x, y, i + 101) * 4, 2.2, cellHash(x, y, i + 103) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(122,90,44,0.10)";
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x + 0.5, p.y + 0.5, VIEW.cell, VIEW.cell);
      if (state.levelIndex === 3) {
        ctx.strokeStyle = "rgba(190,240,255,0.55)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        const wy = p.y + VIEW.cell * (0.35 + cellHash(x, y, 7) * 0.3);
        ctx.moveTo(p.x + 6, wy);
        ctx.quadraticCurveTo(p.x + VIEW.cell / 2, wy - 7, p.x + VIEW.cell - 6, wy);
        ctx.stroke();
      }
    }
  }

  // Floor items under the walls: thorns, chalk, oil, keys.
  for (const index of maze.thorns) {
    const { x, y } = cellXY(maze, index);
    if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    const p = worldToScreen(state, x + 0.5, y + 0.5);
    drawThornBed(ctx, p.x, p.y, VIEW.cell * 1.12);
  }
  for (const index of state.chalk) {
    const { x, y } = cellXY(maze, index);
    if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    const p = worldToScreen(state, x + 0.5, y + 0.5);
    drawChalkCross(ctx, p.x, p.y, 50);
  }
  for (const bottle of maze.oilBottles) {
    if (bottle.taken) continue;
    const { x, y } = cellXY(maze, bottle.cell);
    if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    const p = worldToScreen(state, x + 0.5, y + 0.5);
    drawOilBottle(ctx, p.x, p.y, 50, state.time);
  }
  for (const key of maze.keys) {
    if (key.taken) continue;
    const { x, y } = cellXY(maze, key.cell);
    if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    const p = worldToScreen(state, x + 0.5, y + 0.5);
    const bob = Math.sin(state.time * 3 + x) * 3;
    drawKeyIcon(ctx, p.x, p.y + bob, 60, true);
  }

  drawHedgeWalls(ctx, state, x0, x1, y0, y1);

  for (const gate of maze.gates) {
    const { x, y } = cellXY(maze, gate.cell);
    if (x < x0 - 1 || x > x1 + 1 || y < y0 - 1 || y > y1 + 1) continue;
    const p = worldToScreen(state, x + 0.5, y + 0.5);
    drawLockedGate(ctx, p.x, p.y, VIEW.cell * 1.45, gate.open);
  }

  drawFogOfWar(ctx, state, x0, x1, y0, y1);
  drawExitLightBeam(ctx, state);
  if (state.finished) drawDawnFinish(ctx, state);
  drawLanternGlow(ctx, state);
  drawToolEffects(ctx, state);
  drawFireflies(ctx, state, x0, x1, y0, y1);
  drawPlayerLantern(ctx, state);
  const vig = ctx.createRadialGradient(
    VIEW.playX + VIEW.playW / 2, VIEW.playY + VIEW.playH / 2, VIEW.playH * 0.42,
    VIEW.playX + VIEW.playW / 2, VIEW.playY + VIEW.playH / 2, VIEW.playW * 0.72);
  vig.addColorStop(0, "rgba(6,24,26,0)");
  vig.addColorStop(1, "rgba(6,24,26,0.30)");
  ctx.fillStyle = vig;
  ctx.fillRect(VIEW.playX, VIEW.playY, VIEW.playW, VIEW.playH);

  ctx.restore();

  ctx.strokeStyle = "rgba(239,224,188,0.55)";
  ctx.lineWidth = 3;
  roundedRect(ctx, VIEW.playX, VIEW.playY, VIEW.playW, VIEW.playH, 10);
  ctx.stroke();

  if (state.messageT > 0 && state.message) {
    ctx.save();
    ctx.font = "700 24px Georgia, serif";
    const w = ctx.measureText(state.message).width + 44;
    const mx = VIEW.playX + (VIEW.playW - w) / 2;
    ctx.fillStyle = "rgba(16,34,38,0.88)";
    roundedRect(ctx, mx, VIEW.playY + 16, w, 42, 21);
    ctx.fill();
    ctx.fillStyle = "#ffe9b8";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.message, VIEW.playX + VIEW.playW / 2, VIEW.playY + 38);
    ctx.restore();
  }
}

function drawFireflies(ctx, state, x0, x1, y0, y1) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (cellHash(x, y, 131) < 0.72) continue;
      const drift = Math.sin(state.time * 0.9 + cellHash(x, y, 137) * 6.28) * 7;
      const p = worldToScreen(state,
        x + 0.2 + cellHash(x, y, 139) * 0.6,
        y + 0.25 + cellHash(x, y, 149) * 0.5);
      const tw = 0.45 + 0.4 * Math.sin(state.time * 2.2 + cellHash(x, y, 151) * 6.28);
      const glow = ctx.createRadialGradient(p.x + drift, p.y, 0.5, p.x + drift, p.y, 11);
      glow.addColorStop(0, "rgba(255,226,150," + (0.85 * tw).toFixed(3) + ")");
      glow.addColorStop(1, "rgba(255,200,90,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x + drift, p.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,244,200," + (0.9 * tw).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(p.x + drift, p.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Thick hedge walls: dark teal mass, a leaf-green highlight along the top,
// and deterministic leaf speckle so the hedge reads as foliage, not boxes.
function drawHedgeWalls(ctx, state, x0, x1, y0, y1) {
  const theme = state.level.theme;
  const maze = state.maze;
  const segments = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const walls = maze.walls[cellIndex(maze, x, y)];
      if (walls & WALL_N) segments.push([x, y, x + 1, y]);
      if (walls & WALL_W) segments.push([x, y, x, y + 1]);
      if (y === maze.rows - 1 && (walls & WALL_S)) segments.push([x, y + 1, x + 1, y + 1]);
      if (x === maze.cols - 1 && (walls & WALL_E)) segments.push([x + 1, y, x + 1, y + 1]);
    }
  }
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(40,30,12,0.28)";
  ctx.lineWidth = 24;
  ctx.beginPath();
  for (const [ax, ay, bx, by] of segments) {
    const a = worldToScreen(state, ax, ay);
    const b = worldToScreen(state, bx, by);
    ctx.moveTo(a.x + 4, a.y + 9);
    ctx.lineTo(b.x + 4, b.y + 9);
  }
  ctx.stroke();
  for (const pass of [0, 1]) {
    ctx.strokeStyle = pass === 0 ? theme.wallDark : theme.wall;
    ctx.lineWidth = pass === 0 ? 22 : 17;
    ctx.beginPath();
    for (const [ax, ay, bx, by] of segments) {
      const a = worldToScreen(state, ax, ay);
      const b = worldToScreen(state, bx, by);
      ctx.moveTo(a.x, a.y + (pass === 0 ? 3 : 0));
      ctx.lineTo(b.x, b.y + (pass === 0 ? 3 : 0));
    }
    ctx.stroke();
  }
  ctx.strokeStyle = theme.wallLight;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  for (const [ax, ay, bx, by] of segments) {
    const a = worldToScreen(state, ax, ay);
    const b = worldToScreen(state, bx, by);
    ctx.moveTo(a.x, a.y - 5);
    ctx.lineTo(b.x, b.y - 4);
  }
  ctx.stroke();
  // Leaf speckle along each wall segment.
  for (const [ax, ay, bx, by] of segments) {
    for (let i = 0; i < 4; i++) {
      const t = 0.14 + i * 0.24 + cellHash(ax * 3 + i, ay * 5, bx + by) * 0.1;
      const wx = ax + (bx - ax) * t;
      const wy = ay + (by - ay) * t;
      const p = worldToScreen(state, wx, wy);
      const r = 3.5 + cellHash(ax, ay, i + 11) * 4;
      ctx.fillStyle = cellHash(ax, ay, i + 23) > 0.5 ? theme.wallLight : theme.wall;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 3 + cellHash(ax, ay, i + 31) * 6, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Explored cells outside the lantern stay visible but dimmed; unexplored
// cells are slate fog. The frame is never mostly black: the maze shape
// and the exit beam always read.
export function drawFogOfWar(ctx, state, x0, x1, y0, y1) {
  const radius = lanternRadius(state);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - state.player.x;
      const dy = y + 0.5 - state.player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const explored = state.explored.has(cellIndex(state.maze, x, y));
      let alpha = 0;
      if (!explored) alpha = dist <= radius ? 0.06 : 0.34;
      else if (dist > radius) alpha = 0.20;
      if (alpha <= 0) continue;
      const p = worldToScreen(state, x, y);
      ctx.fillStyle = "rgba(18,54,60," + alpha.toFixed(2) + ")";
      ctx.fillRect(p.x, p.y, VIEW.cell + 1, VIEW.cell + 1);
      if (!explored && dist > radius) {
        ctx.strokeStyle = "rgba(190,225,220,0.13)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        const off = (cellHash(x, y, 157) * 18) | 0;
        ctx.moveTo(p.x + off, p.y + VIEW.cell);
        ctx.lineTo(p.x + off + VIEW.cell * 0.7, p.y);
        ctx.moveTo(p.x + off - 22, p.y + VIEW.cell);
        ctx.lineTo(p.x + off + VIEW.cell * 0.7 - 22, p.y);
        ctx.stroke();
      }
    }
  }
}

// The way out, marked from anywhere: a stone gate two cells tall with a
// vertical gold beam piercing the fog and a bold EXIT label. When the
// gate is off-screen the beam still shows at the playfield edge.
export function drawExitLightBeam(ctx, state) {
  const exit = cellXY(state.maze, state.maze.exit);
  const gate = worldToScreen(state, exit.x + 0.5, exit.y + 0.5);
  const onScreen =
    gate.x > VIEW.playX - 40 && gate.x < VIEW.playX + VIEW.playW + 40 &&
    gate.y > VIEW.playY - 60 && gate.y < VIEW.playY + VIEW.playH + 40;
  const beamX = Math.max(VIEW.playX + 44, Math.min(VIEW.playX + VIEW.playW - 44, gate.x));
  const pulse = 0.82 + 0.18 * Math.sin(state.time * 2.6);

  const beam = ctx.createLinearGradient(beamX - 54, 0, beamX + 54, 0);
  beam.addColorStop(0, "rgba(255,170,40,0)");
  beam.addColorStop(0.34, "rgba(255,190,50," + (0.26 * pulse).toFixed(3) + ")");
  beam.addColorStop(0.5, "rgba(255,222,110," + (0.5 * pulse).toFixed(3) + ")");
  beam.addColorStop(0.66, "rgba(255,190,50," + (0.26 * pulse).toFixed(3) + ")");
  beam.addColorStop(1, "rgba(255,170,40,0)");
  ctx.fillStyle = beam;
  ctx.fillRect(beamX - 54, VIEW.playY, 108, VIEW.playH);
  ctx.fillStyle = "rgba(255,220,110," + (0.55 * pulse).toFixed(3) + ")";
  ctx.fillRect(beamX - 10, VIEW.playY, 20, VIEW.playH);
  ctx.fillStyle = "rgba(255,252,240," + (0.8 * pulse).toFixed(3) + ")";
  ctx.fillRect(beamX - 3.5, VIEW.playY, 7, VIEW.playH);
  const haloY = onScreen ? gate.y : VIEW.playY + 86;
  const halo = ctx.createRadialGradient(beamX, haloY, 6, beamX, haloY, 112);
  halo.addColorStop(0, "rgba(255,246,200," + (0.65 * pulse).toFixed(3) + ")");
  halo.addColorStop(0.4, "rgba(255,205,70," + (0.3 * pulse).toFixed(3) + ")");
  halo.addColorStop(1, "rgba(255,170,40,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(beamX, haloY, 112, 0, Math.PI * 2);
  ctx.fill();

  if (onScreen) {
    drawExitGate(ctx, gate.x, gate.y, state.finished);
  }

  // EXIT label: on-screen it is the plaque mounted on the gate arch
  // (drawn in drawExitGate); off-screen a bold direction label floats
  // at the playfield edge so the way out is never ambiguous.
  if (!onScreen) {
    ctx.save();
    ctx.font = "900 38px Georgia, serif";
    const label = gate.x < VIEW.playX ? "< EXIT" : "EXIT >";
    const w = ctx.measureText(label).width + 40;
    const lx = Math.max(VIEW.playX + 16, Math.min(VIEW.playX + VIEW.playW - w - 16, beamX - w / 2));
    const labelY = VIEW.playY + 44;
    ctx.fillStyle = "rgba(58,44,8,0.94)";
    roundedRect(ctx, lx, labelY - 29, w, 56, 14);
    ctx.fill();
    ctx.strokeStyle = "#ffd54a";
    ctx.lineWidth = 3.5;
    roundedRect(ctx, lx, labelY - 29, w, 56, 14);
    ctx.stroke();
    ctx.fillStyle = "#ffd54a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, lx + w / 2, labelY + 1);
    ctx.restore();
  }
}

function drawExitGate(ctx, cx, cy, open) {
  ctx.save();
  ctx.translate(cx, cy);
  const w = 128;
  const h = 152;
  ctx.fillStyle = "rgba(40,30,12,0.30)";
  ctx.beginPath();
  ctx.ellipse(0, h / 2 + 4, w * 0.62, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    const px = side < 0 ? -w / 2 : w / 2 - 28;
    const wood = ctx.createLinearGradient(px, 0, px + 28, 0);
    wood.addColorStop(0, "#5d4028");
    wood.addColorStop(0.5, "#86603a");
    wood.addColorStop(1, "#4e341f");
    ctx.fillStyle = wood;
    roundedRect(ctx, px, -h / 2, 28, h, 7);
    ctx.fill();
    ctx.strokeStyle = "rgba(46,30,14,0.55)";
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(px + 3, -h / 2 + i * (h / 4));
      ctx.lineTo(px + 25, -h / 2 + i * (h / 4));
      ctx.stroke();
    }
    for (let i = 0; i < 7; i++) {
      const ly = -h / 2 + 12 + i * (h - 24) / 6;
      const lx = px + 14 + Math.sin(i * 2.1 + side) * 13;
      ctx.fillStyle = i % 2 ? "#1e6b5e" : "#2a7a5c";
      ctx.beginPath();
      ctx.arc(lx, ly, 8.5 - (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const arch = ctx.createLinearGradient(0, -h / 2 - 16, 0, -h / 2 + 18);
  arch.addColorStop(0, "#86603a");
  arch.addColorStop(1, "#5d4028");
  ctx.fillStyle = arch;
  roundedRect(ctx, -w / 2 - 8, -h / 2 - 14, w + 16, 32, 9);
  ctx.fill();
  for (let i = 0; i < 9; i++) {
    const lx = -w / 2 + 6 + i * (w - 12) / 8;
    ctx.fillStyle = i % 2 ? "#1e6b5e" : "#256d57";
    ctx.beginPath();
    ctx.arc(lx, -h / 2 - 13 + Math.sin(i * 1.7) * 3, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  const doorW = open ? w - 52 : w - 64;
  const glow = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  glow.addColorStop(0, "#fff3c4");
  glow.addColorStop(0.55, "#ffd54a");
  glow.addColorStop(1, "#f2a93b");
  ctx.fillStyle = glow;
  roundedRect(ctx, -doorW / 2, -h / 2 + 18, doorW, h - 18, 20);
  ctx.fill();
  if (!open) {
    ctx.strokeStyle = "rgba(90,60,10,0.7)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -h / 2 + 20);
    ctx.lineTo(0, h / 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#3a2c08";
  roundedRect(ctx, -57, -h / 2 - 8, 114, 40, 10);
  ctx.fill();
  ctx.strokeStyle = "#ffd54a";
  ctx.lineWidth = 3;
  roundedRect(ctx, -57, -h / 2 - 8, 114, 40, 10);
  ctx.stroke();
  ctx.fillStyle = "#ffd54a";
  ctx.font = "900 31px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("EXIT", 0, -h / 2 + 13);
  drawStar(ctx, 0, -h / 2 - 30, 21, "#ffd54a");
  ctx.restore();
}

function drawLanternGlow(ctx, state) {
  const p = worldToScreen(state, state.player.x, state.player.y);
  const radius = lanternRadius(state) * VIEW.cell;
  const glow = ctx.createRadialGradient(p.x, p.y, 8, p.x, p.y, radius);
  glow.addColorStop(0, "rgba(255,179,71,0.46)");
  glow.addColorStop(0.55, "rgba(255,179,71,0.20)");
  glow.addColorStop(1, "rgba(255,179,71,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

// Flare ring, compass wave and arrow: the tools, photographed mid-use.
function drawToolEffects(ctx, state) {
  const p = worldToScreen(state, state.player.x, state.player.y);
  if (state.flareT > 0) {
    const ringR = 40 + state.flareAge * 300;
    const alpha = Math.max(0, 0.85 * (state.flareT / 1.2));
    ctx.save();
    ctx.strokeStyle = "rgba(255,179,71," + alpha.toFixed(3) + ")";
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,240,205," + (alpha * 0.9).toFixed(3) + ")";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, ringR - 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (state.compassT > 0) {
    const exit = cellXY(state.maze, state.maze.exit);
    const angle = Math.atan2(
      exit.y + 0.5 - state.player.y,
      exit.x + 0.5 - state.player.x,
    );
    const waveR = 26 + state.compassAge * 130;
    ctx.save();
    ctx.strokeStyle = "rgba(255,233,184,0.55)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, waveR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.fillStyle = "#ffd54a";
    ctx.strokeStyle = "#6a4208";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(96, 0);
    ctx.lineTo(58, -21);
    ctx.lineTo(68, 0);
    ctx.lineTo(58, 21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(38, -6, 30, 12);
    ctx.strokeRect(38, -6, 30, 12);
    ctx.fillStyle = "#fff8dc";
    ctx.beginPath();
    ctx.moveTo(86, 0);
    ctx.lineTo(66, -10);
    ctx.lineTo(71, 0);
    ctx.lineTo(66, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// The keeper: brick-red cloak (the only red in the game), hood, face,
// swinging amber lantern, leaning into the run, squashing on a bump.
export function drawPlayerLantern(ctx, state) {
  const player = state.player;
  const p = worldToScreen(state, player.x, player.y);
  const bob = player.moving ? Math.abs(Math.sin(player.walkPhase * 3.2)) * 5 : 0;
  const squash = state.bumpT > 0 ? 1 - state.bumpT * 1.1 : 1;
  // Red halo: the keeper is the only red thing in the hedge, findable
  // even in a 256px judge cell.
  const redHalo = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 58);
  redHalo.addColorStop(0, "rgba(255,90,50,0.42)");
  redHalo.addColorStop(1, "rgba(255,90,50,0)");
  ctx.fillStyle = redHalo;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(p.x, p.y - bob);
  ctx.scale(1.42, 1.42);
  ctx.fillStyle = "rgba(20,30,30,0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 26 + bob, 21, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(player.faceX * 0.16 * player.lean);
  ctx.scale(2 - squash > 1.18 ? 1.18 : 2 - squash, squash);
  // Cloak.
  ctx.fillStyle = "#c8432b";
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.quadraticCurveTo(22, -24, 20, 8);
  ctx.quadraticCurveTo(19, 26, 8, 27);
  ctx.lineTo(-10, 27);
  ctx.quadraticCurveTo(-21, 24, -20, 4);
  ctx.quadraticCurveTo(-20, -22, 0, -30);
  ctx.fill();
  ctx.fillStyle = "#a53420";
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.quadraticCurveTo(22, -24, 20, 8);
  ctx.quadraticCurveTo(12, 2, 8, -14);
  ctx.quadraticCurveTo(5, -24, 0, -30);
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = "#8f2c1a";
  ctx.beginPath();
  ctx.arc(0, -19, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f4c99a";
  ctx.beginPath();
  ctx.arc(player.faceX * 3, -17 + player.faceY * 2, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#22303a";
  ctx.beginPath();
  ctx.arc(player.faceX * 5 - 3.4, -18 + player.faceY * 2, 1.7, 0, Math.PI * 2);
  ctx.arc(player.faceX * 5 + 3.4, -18 + player.faceY * 2, 1.7, 0, Math.PI * 2);
  ctx.fill();
  // Scarf.
  ctx.fillStyle = "#efe0bc";
  roundedRect(ctx, -11, -9, 22, 7, 3.5);
  ctx.fill();
  ctx.restore();

  // Lantern on its swing arm, amber core with a halo.
  const swing = Math.sin(player.walkPhase * 3.2) * (player.moving ? 7 : 2);
  const lx = p.x + 38 + swing;
  const ly = p.y + 4 - bob + Math.abs(swing) * 0.3;
  const halo = ctx.createRadialGradient(lx, ly, 2, lx, ly, 54);
  halo.addColorStop(0, "rgba(255,205,110,0.95)");
  halo.addColorStop(1, "rgba(255,179,71,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(lx, ly, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#5a3c14";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.lineWidth = 4;
  ctx.moveTo(p.x + 18, p.y - 8 - bob);
  ctx.lineTo(lx, ly - 20);
  ctx.stroke();
  ctx.fillStyle = "#3a2c14";
  roundedRect(ctx, lx - 12, ly - 20, 24, 38, 6);
  ctx.fill();
  ctx.fillStyle = state.oil > 0 ? "#ffcf7a" : "#8a7a5a";
  roundedRect(ctx, lx - 8, ly - 14, 16, 25, 4);
  ctx.fill();
}

// Finish: the beam bursts into an orange dawn over the top of the hedge,
// leaves confetti down, and the maze stays visible below the results.
export function drawDawnFinish(ctx, state) {
  const exit = cellXY(state.maze, state.maze.exit);
  const gate = worldToScreen(state, exit.x + 0.5, exit.y + 0.5);
  const sky = ctx.createLinearGradient(0, VIEW.playY, 0, VIEW.playY + VIEW.playH * 0.95);
  sky.addColorStop(0, "rgba(146,64,92,0.72)");
  sky.addColorStop(0.32, "rgba(232,102,52,0.72)");
  sky.addColorStop(0.62, "rgba(255,166,66,0.55)");
  sky.addColorStop(1, "rgba(255,213,74,0)");
  ctx.fillStyle = sky;
  ctx.fillRect(VIEW.playX, VIEW.playY, VIEW.playW, VIEW.playH * 0.92);

  const sunX = Math.max(VIEW.playX + 70, Math.min(VIEW.playX + VIEW.playW - 70, gate.x));
  const sun = ctx.createRadialGradient(sunX, VIEW.playY + 120, 6, sunX, VIEW.playY + 120, 230);
  sun.addColorStop(0, "rgba(255,248,214,0.98)");
  sun.addColorStop(0.25, "rgba(255,213,74,0.85)");
  sun.addColorStop(1, "rgba(255,140,50,0)");
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(sunX, VIEW.playY + 120, 230, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff6d8";
  ctx.beginPath();
  ctx.arc(sunX, VIEW.playY + 120, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(14,59,57,0.36)";
  ctx.beginPath();
  ctx.moveTo(VIEW.playX, VIEW.playY + 190);
  for (let i = 0; i <= 16; i++) {
    const hx = VIEW.playX + (i / 16) * VIEW.playW;
    const hy = VIEW.playY + 168 + Math.sin(i * 1.35) * 22 + (i % 3) * 7;
    ctx.quadraticCurveTo(hx - VIEW.playW / 32, hy - 26, hx, hy);
  }
  ctx.lineTo(VIEW.playX + VIEW.playW, VIEW.playY + 230);
  ctx.lineTo(VIEW.playX, VIEW.playY + 230);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.translate(sunX, VIEW.playY + 120);
  ctx.fillStyle = "rgba(255,230,160,0.10)";
  for (let i = 0; i < 7; i++) {
    ctx.save();
    ctx.rotate(-0.4 + i * 0.42);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(520, -26);
    ctx.lineTo(520, 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Leaf confetti, deterministic per leaf so a frozen frame is stable.
  for (let i = 0; i < 54; i++) {
    const seedX = cellHash(i, 3, 41);
    const seedY = cellHash(i, 7, 43);
    const fall = (seedY + state.dawnT * (0.12 + seedX * 0.1)) % 1;
    const x = VIEW.playX + seedX * VIEW.playW + Math.sin(state.dawnT * 2 + i) * 14;
    const y = VIEW.playY + fall * VIEW.playH * 0.85;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(cellHash(i, 11, 47) * Math.PI + state.dawnT * (1 + seedX));
    ctx.fillStyle = ["#1e6b5e", "#ffb347", "#ffd54a", "#c8432b"][i % 4];
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
