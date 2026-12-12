// Run HUD and panels: time, steps, map percent and oil are always on
// screen in large numerals, the tool bar names every key, and the
// results panel lands over the maze at dawn.
import { VIEW, drawStar, drawKeyIcon } from "./render.js";
import { exploredPercent } from "./fog.js";
import { formatRunTime } from "./run.js";
import { oilSegments } from "./tools.js";

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hudStat(ctx, x, label, value, color) {
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#9fc4b8";
  ctx.font = "800 16px Georgia, serif";
  ctx.fillText(label, x, 17);
  ctx.fillStyle = color || "#fff6d8";
  ctx.font = "900 34px Georgia, serif";
  ctx.fillText(value, x, 41);
  ctx.restore();
}

// Top bar: LANTERNFALL, maze number, TIME, STEPS, MAP, WRONG TURNS, key
// count and the oil bar. Present in every state, including the map.
export function drawRunHud(ctx, state) {
  ctx.save();
  ctx.fillStyle = "#0a2e2c";
  ctx.fillRect(0, 0, VIEW.width, VIEW.hudH);
  ctx.fillStyle = "#1e6b5e";
  ctx.fillRect(0, VIEW.hudH - 3, VIEW.width, 3);

  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd54a";
  ctx.font = "900 26px Georgia, serif";
  ctx.fillText("LANTERNFALL", 18, 29);
  ctx.fillStyle = "#efe0bc";
  ctx.font = "800 20px Georgia, serif";
  ctx.fillText("MAZE " + (state.levelIndex + 1) + "/5", 238, 30);

  hudStat(ctx, 356, "TIME", formatRunTime(state.elapsed));
  hudStat(ctx, 484, "STEPS", String(state.steps));
  hudStat(ctx, 612, "MAP", exploredPercent(state) + "%");
  hudStat(ctx, 726, "WRONG TURNS", String(state.wrongTurns),
    state.wrongTurns > 0 ? "#ffb0a0" : "#fff6d8");

  if (state.maze.keys.length > 0) {
    drawKeyIcon(ctx, 902, 28, 40, state.keysHeld > 0);
    ctx.fillStyle = state.keysHeld > 0 ? "#ffd54a" : "#7a8a84";
    ctx.font = "900 29px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText("x" + state.keysHeld, 928, 30);
  }

  // Oil bar: five segments, amber when healthy, red and warning when low.
  const oilX = 1010;
  ctx.fillStyle = "#9fc4b8";
  ctx.font = "800 16px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("OIL", oilX, 17);
  const segments = oilSegments(state);
  const low = state.oil <= 25;
  for (let i = 0; i < 5; i++) {
    const sx = oilX + i * 44;
    ctx.fillStyle = "rgba(239,224,188,0.18)";
    roundedRect(ctx, sx, 28, 38, 20, 5);
    ctx.fill();
    if (i < segments) {
      ctx.fillStyle = low ? "#e23b2e" : "#ffb347";
      roundedRect(ctx, sx, 28, 38, 20, 5);
      ctx.fill();
    }
  }
  if (low && !state.finished) {
    const blink = 0.8 + 0.2 * Math.sin(state.time * 6);
    ctx.fillStyle = "rgba(226,59,46," + blink.toFixed(3) + ")";
    roundedRect(ctx, oilX + 104, 6, 140, 27, 13);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 20px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("OIL LOW!", oilX + 174, 17);
    if (!state.fullMap) {
      // Banner over the hedge: critical oil must read in a thumbnail.
      const bw = 340;
      const bx = VIEW.playX + 30;
      ctx.fillStyle = "rgba(180,26,18," + blink.toFixed(3) + ")";
      roundedRect(ctx, bx, VIEW.playY + 14, bw, 58, 16);
      ctx.fill();
      ctx.strokeStyle = "#ffd54a";
      ctx.lineWidth = 4;
      roundedRect(ctx, bx, VIEW.playY + 14, bw, 58, 16);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 38px Georgia, serif";
      ctx.fillText("! OIL LOW !", bx + bw / 2, VIEW.playY + 45);
    }
  }
  ctx.restore();
}

// Bottom bar: every tool with its key, plus movement and click hints.
export function drawToolBar(ctx, state) {
  ctx.save();
  ctx.fillStyle = "#0a2e2c";
  ctx.fillRect(0, VIEW.toolY, VIEW.width, VIEW.toolH);
  ctx.fillStyle = "#1e6b5e";
  ctx.fillRect(0, VIEW.toolY, VIEW.width, 3);
  ctx.textBaseline = "middle";
  const tools = [
    ["SPACE", "FLARE"],
    ["C", "CHALK"],
    ["Q", "COMPASS"],
    ["M", "MAP"],
    ["R", "RESTART"],
  ];
  let x = 22;
  for (const [key, label] of tools) {
    ctx.font = "900 20px Georgia, serif";
    const keyW = ctx.measureText(key).width + 20;
    ctx.fillStyle = "#efe0bc";
    roundedRect(ctx, x, VIEW.toolY + 9, keyW, 30, 7);
    ctx.fill();
    ctx.fillStyle = "#22303a";
    ctx.textAlign = "center";
    ctx.fillText(key, x + keyW / 2, VIEW.toolY + 25);
    ctx.fillStyle = "#fff6d8";
    ctx.textAlign = "left";
    ctx.font = "800 21px Georgia, serif";
    ctx.fillText(label, x + keyW + 9, VIEW.toolY + 25);
    x += keyW + ctx.measureText(label).width + 42;
  }
  ctx.fillStyle = "#9fc4b8";
  ctx.font = "700 19px Georgia, serif";
  ctx.textAlign = "right";
  ctx.fillText("WASD MOVE · CLICK TO WALK", VIEW.width - 22, VIEW.toolY + 25);
  void state;
  ctx.restore();
}

// Parchment results over the dawn maze: effort numbers, stars, score,
// and the NEXT MAZE button (its rectangle is returned for clicks).
export function drawResultsPanel(ctx, state) {
  const w = 648;
  const h = 478;
  const x = VIEW.playX + (VIEW.playW - w) / 2 - 46;
  const y = VIEW.playY + 84;
  ctx.save();
  ctx.fillStyle = "rgba(20,34,38,0.35)";
  roundedRect(ctx, x + 8, y + 10, w, h, 18);
  ctx.fill();
  ctx.fillStyle = "#efe0bc";
  roundedRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = "#b99a5e";
  ctx.lineWidth = 4;
  roundedRect(ctx, x + 6, y + 6, w - 12, h - 12, 14);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#22303a";
  ctx.font = "900 60px Georgia, serif";
  ctx.fillText("MAZE CLEARED!", x + w / 2, y + 60);

  for (let i = 0; i < 3; i++) {
    const lit = i < state.finalStars;
    drawStar(ctx, x + w / 2 - 88 + i * 88, y + 136, 40, lit ? "#f2b81e" : "#c9b98e");
  }

  ctx.font = "800 27px Georgia, serif";
  ctx.fillStyle = "#3a4a52";
  const rows = [
    ["TIME", formatRunTime(state.elapsed)],
    ["STEPS", String(state.steps)],
    ["WRONG TURNS", String(state.wrongTurns)],
    ["MAP", state.finalMapPct + "%"],
  ];
  rows.forEach(([label, value], i) => {
    const rx = x + 92 + (i % 2) * 292;
    const ry = y + 204 + Math.floor(i / 2) * 72;
    ctx.textAlign = "left";
    ctx.fillStyle = "#7a6440";
    ctx.font = "800 22px Georgia, serif";
    ctx.fillText(label, rx, ry - 20);
    ctx.fillStyle = "#22303a";
    ctx.font = "900 44px Georgia, serif";
    ctx.fillText(value, rx, ry + 18);
  });

  ctx.textAlign = "center";
  ctx.fillStyle = "#7a6440";
  ctx.font = "800 19px Georgia, serif";
  ctx.fillText("SCORE", x + w / 2, y + 316);
  ctx.fillStyle = "#22303a";
  ctx.font = "900 64px Georgia, serif";
  ctx.fillText(state.finalScore.toLocaleString("en-US"), x + w / 2, y + 360);

  const button = { x: x + w / 2 - 130, y: y + h - 8, w: 260, h: 0 };
  ctx.restore();
  return button;
}

// The NEXT MAZE button sits under the panel so the score stays readable;
// drawn separately because its click rectangle must match exactly.
export function drawNextMazeButton(ctx, state) {
  const w = 648;
  const x = VIEW.playX + (VIEW.playW - w) / 2 - 46;
  const y = VIEW.playY + 84 + 478 - 82;
  const button = { x: x + w / 2 - 176, y, w: 352, h: 66 };
  ctx.save();
  ctx.fillStyle = "#1e6b5e";
  roundedRect(ctx, button.x, button.y, button.w, button.h, 14);
  ctx.fill();
  ctx.strokeStyle = "#ffd54a";
  ctx.lineWidth = 3;
  roundedRect(ctx, button.x, button.y, button.w, button.h, 14);
  ctx.stroke();
  ctx.fillStyle = "#fff6d8";
  ctx.font = "900 34px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const label = state.levelIndex >= 4 ? "WALK IT AGAIN >" : "NEXT MAZE >";
  ctx.fillText(label, button.x + button.w / 2, button.y + button.h / 2 + 1);
  ctx.restore();
  return button;
}

// Entry gate only: title, one line of story, controls, click to begin.
// This screen is never a screenshot; the run starts the moment it closes.
export function drawTitleGate(ctx, state) {
  ctx.save();
  ctx.fillStyle = "rgba(7,29,28,0.72)";
  ctx.fillRect(0, VIEW.hudH, VIEW.width, VIEW.height - VIEW.hudH);
  const w = 760;
  const h = 430;
  const x = (VIEW.width - w) / 2;
  const y = 150;
  ctx.fillStyle = "#efe0bc";
  roundedRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = "#b99a5e";
  ctx.lineWidth = 4;
  roundedRect(ctx, x + 7, y + 7, w - 14, h - 14, 16);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#0e3b39";
  ctx.font = "900 64px Georgia, serif";
  ctx.fillText("LANTERNFALL", VIEW.width / 2, y + 78);
  ctx.fillStyle = "#7a6440";
  ctx.font = "italic 700 28px Georgia, serif";
  ctx.fillText("The Sunken Hedge", VIEW.width / 2, y + 128);
  ctx.fillStyle = "#22303a";
  ctx.font = "700 24px Georgia, serif";
  ctx.fillText("Cross five fog-bound mazes before your lantern oil runs dry.", VIEW.width / 2, y + 186);
  ctx.fillText("Follow the gold beam to the exit. The parchment map fills as you walk.", VIEW.width / 2, y + 224);
  ctx.font = "800 23px Georgia, serif";
  ctx.fillText("WASD / ARROWS move · CLICK walk · SPACE flare", VIEW.width / 2, y + 282);
  ctx.fillText("C chalk · Q compass · M map · R restart", VIEW.width / 2, y + 318);
  const pulse = 0.75 + 0.25 * Math.sin(state.time * 4);
  ctx.fillStyle = "rgba(30,107,94," + pulse.toFixed(3) + ")";
  roundedRect(ctx, VIEW.width / 2 - 190, y + h - 78, 380, 56, 14);
  ctx.fill();
  ctx.fillStyle = "#fff6d8";
  ctx.font = "900 27px Georgia, serif";
  ctx.fillText("CLICK OR PRESS ENTER", VIEW.width / 2, y + h - 49);
  ctx.restore();
}
