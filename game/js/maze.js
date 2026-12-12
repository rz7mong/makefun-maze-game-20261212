// Maze generation: a seeded recursive backtracker, braided so loops give
// real alternate routes, with the exit placed at the BFS-farthest cell.
// Walls are a bitmask per cell: N=1, E=2, S=4, W=8.
export const WALL_N = 1;
export const WALL_E = 2;
export const WALL_S = 4;
export const WALL_W = 8;

export const DIRS = [
  { dx: 0, dy: -1, wall: WALL_N, opposite: WALL_S, name: "north" },
  { dx: 1, dy: 0, wall: WALL_E, opposite: WALL_W, name: "east" },
  { dx: 0, dy: 1, wall: WALL_S, opposite: WALL_N, name: "south" },
  { dx: -1, dy: 0, wall: WALL_W, opposite: WALL_E, name: "west" },
];

// Small deterministic PRNG so a seed always grows the same hedge.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function cellIndex(maze, x, y) {
  return y * maze.cols + x;
}

export function cellXY(maze, index) {
  return { x: index % maze.cols, y: Math.floor(index / maze.cols) };
}

export function insideMaze(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows;
}

// Open neighbours of a cell (no wall between), as cell indices.
export function openNeighbours(maze, index) {
  const { x, y } = cellXY(maze, index);
  const walls = maze.walls[index];
  const out = [];
  for (const dir of DIRS) {
    if (walls & dir.wall) continue;
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (insideMaze(maze, nx, ny)) out.push(cellIndex(maze, nx, ny));
  }
  return out;
}

export function cellDegree(maze, index) {
  return openNeighbours(maze, index).length;
}

export function isDeadEnd(maze, index) {
  return cellDegree(maze, index) === 1;
}

// Breadth-first distances from one cell. `passable(index)` may veto cells
// (a locked gate, unexplored fog) so click-to-walk only uses known routes.
export function bfsDistances(maze, from, passable) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const prev = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [from];
  dist[from] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const next of openNeighbours(maze, cur)) {
      if (dist[next] !== -1) continue;
      if (passable && !passable(next)) continue;
      dist[next] = dist[cur] + 1;
      prev[next] = cur;
      queue.push(next);
    }
  }
  return { dist, prev };
}

export function bfsPath(maze, from, to, passable) {
  if (from === to) return [from];
  const { dist, prev } = bfsDistances(maze, from, passable);
  if (dist[to] < 0) return null;
  const path = [];
  let cur = to;
  while (cur !== -1) {
    path.push(cur);
    cur = prev[cur];
  }
  return path.reverse();
}

// Carve the maze: iterative recursive backtracker from the south-west
// start corner, then braid, then place exit, keys, gates, oil and thorns.
export function generateMaze(level) {
  const maze = {
    cols: level.cols,
    rows: level.rows,
    walls: new Uint8Array(level.cols * level.rows).fill(15),
    start: 0,
    exit: 0,
    keys: [],
    gates: [],
    oilBottles: [],
    thorns: new Set(),
  };
  const rand = seededRandom(level.seed);
  maze.start = cellIndex(maze, 0, level.rows - 1);

  const visited = new Uint8Array(level.cols * level.rows);
  const stack = [maze.start];
  visited[maze.start] = 1;
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const { x, y } = cellXY(maze, cur);
    const options = DIRS.filter((dir) => {
      const nx = x + dir.dx;
      const ny = y + dir.dy;
      return insideMaze(maze, nx, ny) && !visited[cellIndex(maze, nx, ny)];
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = options[Math.floor(rand() * options.length)];
    const next = cellIndex(maze, x + dir.dx, y + dir.dy);
    maze.walls[cur] &= ~dir.wall;
    maze.walls[next] &= ~dir.opposite;
    visited[next] = 1;
    stack.push(next);
  }

  braidLoops(maze, rand, 0.12);
  placeExitAtFarthestCell(maze);
  placeKeysAndGates(maze, level, rand);
  placeOilAndThorns(maze, level, rand);
  return maze;
}

// Knock through a wall at 12% of dead ends so the hedge has loops and a
// wrong turn can sometimes loop back instead of always backtracking.
export function braidLoops(maze, rand, fraction) {
  const deadEnds = [];
  for (let i = 0; i < maze.walls.length; i++) {
    if (isDeadEnd(maze, i)) deadEnds.push(i);
  }
  for (const index of deadEnds) {
    if (rand() > fraction) continue;
    const { x, y } = cellXY(maze, index);
    const closed = DIRS.filter((dir) => {
      const nx = x + dir.dx;
      const ny = y + dir.dy;
      return (maze.walls[index] & dir.wall) && insideMaze(maze, nx, ny);
    });
    if (closed.length === 0) continue;
    const dir = closed[Math.floor(rand() * closed.length)];
    const next = cellIndex(maze, x + dir.dx, y + dir.dy);
    maze.walls[index] &= ~dir.wall;
    maze.walls[next] &= ~dir.opposite;
  }
}

// The way out is the cell farthest from the start by walking distance,
// so every run crosses the whole hedge. Its gold beam marks it from afar.
export function placeExitAtFarthestCell(maze) {
  const { dist } = bfsDistances(maze, maze.start, null);
  let best = maze.start;
  for (let i = 0; i < dist.length; i++) {
    if (dist[i] > dist[best]) best = i;
  }
  maze.exit = best;
  return best;
}

// Keys hide in dead ends far from the start-to-exit route; each locked
// gate sits on that route, so the detour to the key is never optional.
export function placeKeysAndGates(maze, level, rand) {
  maze.keys = [];
  maze.gates = [];
  if (!level.keys) return;
  const route = bfsPath(maze, maze.start, maze.exit, null) || [];
  const routeSet = new Set(route);
  const { dist } = bfsDistances(maze, maze.start, null);

  const deadEnds = [];
  for (let i = 0; i < maze.walls.length; i++) {
    if (i === maze.start || i === maze.exit) continue;
    if (isDeadEnd(maze, i) && !routeSet.has(i)) deadEnds.push(i);
  }
  deadEnds.sort((a, b) => dist[b] - dist[a]);
  const keySpots = deadEnds.filter((_, i) => i % 2 === 0);
  for (let k = 0; k < level.keys && k < keySpots.length; k++) {
    maze.keys.push({ cell: keySpots[k], taken: false });
  }

  for (let k = 0; k < level.keys; k++) {
    const at = Math.floor(route.length * (0.55 + 0.18 * k));
    const cell = route[Math.min(route.length - 2, Math.max(2, at))];
    if (cell !== undefined && cell !== maze.exit && !maze.gates.some((g) => g.cell === cell)) {
      maze.gates.push({ cell, open: false });
    }
  }
  void rand;
}

// Oil bottles reward two or three dead ends; thorn beds (later mazes)
// slow the keeper and leak oil, and can be routed around via the loops.
export function placeOilAndThorns(maze, level, rand) {
  maze.oilBottles = [];
  maze.thorns = new Set();
  const taken = new Set([maze.start, maze.exit]);
  for (const key of maze.keys) taken.add(key.cell);
  for (const gate of maze.gates) taken.add(gate.cell);

  const deadEnds = [];
  for (let i = 0; i < maze.walls.length; i++) {
    if (!taken.has(i) && isDeadEnd(maze, i)) deadEnds.push(i);
  }
  shuffle(deadEnds, rand);
  for (let i = 0; i < Math.min(level.oilBottles, deadEnds.length); i++) {
    maze.oilBottles.push({ cell: deadEnds[i], taken: false });
    taken.add(deadEnds[i]);
  }

  if (level.thorns > 0) {
    const route = new Set(bfsPath(maze, maze.start, maze.exit, null) || []);
    const candidates = [];
    for (let i = 0; i < maze.walls.length; i++) {
      if (!taken.has(i) && cellDegree(maze, i) >= 2) candidates.push(i);
    }
    shuffle(candidates, rand);
    // Half the thorns threaten the main route, half guard the side loops.
    const onRoute = candidates.filter((i) => route.has(i));
    const offRoute = candidates.filter((i) => !route.has(i));
    const picks = [
      ...onRoute.slice(0, Math.ceil(level.thorns / 2)),
      ...offRoute.slice(0, Math.floor(level.thorns / 2)),
    ];
    for (const cell of picks) maze.thorns.add(cell);
  }
}

function shuffle(list, rand) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Stable per-cell hash for leaf speckle and stone grain: the same hedge
// always grows the same leaves, frame after frame.
export function cellHash(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + (salt || 0) * 974634211) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
