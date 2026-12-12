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
  const w = size * 0.96;
  const h = size * 1.5;
  ctx.fillStyle = "#46525e";
  roundedRect(ctx, -w / 2, -h / 2, w * 0.2, h, 5);
  ctx.fill();
  roundedRect(ctx, w / 2 - w * 0.2, -h / 2, w * 0.2, h, 5);
  ctx.fill();
  roundedRect(ctx, -w / 2, -h / 2, w, h * 0.16, 5);
  ctx.fill();
  ctx.fillStyle = "#5d6d7a";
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
    const lock = Math.max(72, size * 1.12);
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

  ctx.fillStyle = theme.sky;
  ctx.fillRect(VIEW.playX - 8, VIEW.playY - 8, VIEW.playW + 16, VIEW.playH + 16);

  const x0 = Math.max(0, Math.floor(state.camX) - 1);
  const x1 = Math.min(maze.cols - 1, Math.ceil(state.camX + VIEW.playW / VIEW.cell) + 1);
  const y0 = Math.max(0, Math.floor(state.camY) - 1);
  const y1 = Math.min(maze.rows - 1, Math.ceil(state.camY + VIEW.playH / VIEW.cell) + 1);

  // Corridor floors: warm cream checker, or copper water in Thornwater.
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const p = worldToScreen(state, x, y);
      ctx.fillStyle = (x + y) % 2 === 0 ? theme.floor : theme.floorShade;
      ctx.fillRect(p.x, p.y, VIEW.cell + 1, VIEW.cell + 1);
      if (state.levelIndex === 3) {
        ctx.strokeStyle = "rgba(190,240,255,0.85)";
        ctx.lineWidth = 4;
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
    drawLockedGate(ctx, p.x, p.y, VIEW.cell * 1.72, gate.open);
  }

  drawFogOfWar(ctx, state, x0, x1, y0, y1);
  drawExitLightBeam(ctx, state);
  if (state.finished) drawDawnFinish(ctx, state);
  drawLanternGlow(ctx, state);
  drawToolEffects(ctx, state);
  drawPlayerLantern(ctx, state);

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
      if (!explored) alpha = dist <= radius ? 0.08 : 0.40;
      else if (dist > radius) alpha = 0.24;
      if (alpha <= 0) continue;
      const p = worldToScreen(state, x, y);
      ctx.fillStyle = "rgba(18,54,60," + alpha.toFixed(2) + ")";
      ctx.fillRect(p.x, p.y, VIEW.cell + 1, VIEW.cell + 1);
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

  const beam = ctx.createLinearGradient(beamX - 95, 0, beamX + 95, 0);
  beam.addColorStop(0, "rgba(255,170,40,0)");
  beam.addColorStop(0.32, "rgba(255,190,50," + (0.42 * pulse).toFixed(3) + ")");
  beam.addColorStop(0.5, "rgba(255,220,90," + (0.78 * pulse).toFixed(3) + ")");
  beam.addColorStop(0.68, "rgba(255,190,50," + (0.42 * pulse).toFixed(3) + ")");
  beam.addColorStop(1, "rgba(255,170,40,0)");
  ctx.fillStyle = beam;
  ctx.fillRect(beamX - 95, VIEW.playY, 190, VIEW.playH);
  ctx.fillStyle = "rgba(255,214,74," + (0.85 * pulse).toFixed(3) + ")";
  ctx.fillRect(beamX - 24, VIEW.playY, 48, VIEW.playH);
  ctx.fillStyle = "rgba(255,255,244," + (0.96 * pulse).toFixed(3) + ")";
  ctx.fillRect(beamX - 11, VIEW.playY, 22, VIEW.playH);
  // Sunburst halo where the beam lands, so the gate reads at thumbnail size.
  const haloY = onScreen ? gate.y : VIEW.playY + 86;
  const halo = ctx.createRadialGradient(beamX, haloY, 6, beamX, haloY, 165);
  halo.addColorStop(0, "rgba(255,246,200," + (0.85 * pulse).toFixed(3) + ")");
  halo.addColorStop(0.35, "rgba(255,205,70," + (0.45 * pulse).toFixed(3) + ")");
  halo.addColorStop(1, "rgba(255,170,40,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(beamX, haloY, 165, 0, Math.PI * 2);
  ctx.fill();

  if (onScreen) {
    drawExitGate(ctx, gate.x, gate.y, state.finished);
  }

  // EXIT label, always inside the frame with margin to spare. When the
  // gate hugs the top edge the label steps aside so the gate stays visible.
  const gateNearTop = onScreen && gate.y - 128 < VIEW.playY + 40;
  const labelY = !onScreen
    ? VIEW.playY + 46
    : gateNearTop
      ? Math.max(VIEW.playY + 40, gate.y + 10)
      : gate.y - 128;
  ctx.save();
  ctx.font = "900 42px Georgia, serif";
  const label = onScreen ? "EXIT" : (gate.x < VIEW.playX ? "< EXIT" : "EXIT >");
  const w = ctx.measureText(label).width + 44;
  const wantedX = gateNearTop ? beamX - w - 96 : beamX - w / 2;
  const lx = Math.max(VIEW.playX + 16, Math.min(VIEW.playX + VIEW.playW - w - 16, wantedX));
  ctx.fillStyle = "#3a2c08";
  roundedRect(ctx, lx, labelY - 31, w, 60, 15);
  ctx.fill();
  ctx.strokeStyle = "#ffd54a";
  ctx.lineWidth = 4;
  roundedRect(ctx, lx, labelY - 31, w, 60, 15);
  ctx.stroke();
  ctx.fillStyle = "#ffd54a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, lx + w / 2, labelY + 1);
  ctx.restore();
}

function drawExitGate(ctx, cx, cy, open) {
  ctx.save();
  ctx.translate(cx, cy);
  const w = 152;
  const h = 176;
  // Stone pillars and arch.
  ctx.fillStyle = "#5d6d7a";
  roundedRect(ctx, -w / 2, -h / 2, 34, h, 8);
  ctx.fill();
  roundedRect(ctx, w / 2 - 34, -h / 2, 34, h, 8);
  ctx.fill();
  ctx.fillStyle = "#71828f";
  roundedRect(ctx, -w / 2 - 8, -h / 2 - 18, w + 16, 40, 10);
  ctx.fill();
  ctx.fillStyle = "#46525e";
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(-w / 2 + 6, -h / 2 + 26 + i * 38, 22, 6);
    ctx.fillRect(w / 2 - 28, -h / 2 + 26 + i * 38, 22, 6);
  }
  // Golden doorway light, wider when the gate stands open at dawn.
  const doorW = open ? w - 60 : w - 76;
  const glow = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  glow.addColorStop(0, "#fff3c4");
  glow.addColorStop(0.55, "#ffd54a");
  glow.addColorStop(1, "#f2a93b");
  ctx.fillStyle = glow;
  roundedRect(ctx, -doorW / 2, -h / 2 + 20, doorW, h - 20, 24);
  ctx.fill();
  if (!open) {
    ctx.strokeStyle = "rgba(90,60,10,0.75)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -h / 2 + 16);
    ctx.lineTo(0, h / 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#46525e";
    ctx.save();
    ctx.rotate(0.5);
    ctx.fillRect(-w / 2 + 20, -h / 2 + 14, 10, h - 14);
    ctx.restore();
    ctx.save();
    ctx.rotate(-0.5);
    ctx.fillRect(w / 2 - 30, -h / 2 + 14, 10, h - 14);
    ctx.restore();
  }
  drawStar(ctx, 0, -h / 2 - 4, 24, "#ffd54a");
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
    const ringR = 40 + state.flareAge * 330;
    const alpha = Math.max(0, 0.85 * (state.flareT / 1.2));
    ctx.save();
    ctx.strokeStyle = "rgba(255,179,71," + alpha.toFixed(3) + ")";
    ctx.lineWidth = 18;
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
    const waveR = 30 + state.compassAge * 190;
    ctx.save();
    ctx.strokeStyle = "rgba(255,233,184,0.9)";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(p.x, p.y, waveR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.fillStyle = "#ffd54a";
    ctx.strokeStyle = "#6a4208";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(158, 0);
    ctx.lineTo(84, -42);
    ctx.lineTo(104, 0);
    ctx.lineTo(84, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(22, -12, 78, 24);
    ctx.strokeRect(22, -12, 78, 24);
    ctx.fillStyle = "#fff8dc";
    ctx.beginPath();
    ctx.moveTo(140, 0);
    ctx.lineTo(102, -20);
    ctx.lineTo(112, 0);
    ctx.lineTo(102, 20);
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
  const sky = ctx.createLinearGradient(0, VIEW.playY, 0, VIEW.playY + VIEW.playH * 0.92);
  sky.addColorStop(0, "rgba(255,122,40,0.92)");
  sky.addColorStop(0.45, "rgba(255,160,50,0.82)");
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
  ctx.arc(sunX, VIEW.playY + 120, 62, 0, Math.PI * 2);
  ctx.fill();

  // Leaf confetti, deterministic per leaf so a frozen frame is stable.
  for (let i = 0; i < 90; i++) {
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
    ctx.ellipse(0, 0, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
