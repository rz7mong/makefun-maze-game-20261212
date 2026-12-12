// The five named mazes. Each is harder for a visible reason: a smaller
// lantern radius, a locked gate that forces a detour, thorn beds, or a
// second key. Themes change the wall and corridor palette per maze.
export const MAZE_LEVELS = [
  {
    name: "The Outer Hedge",
    cols: 21, rows: 15, seed: 1050,
    lantern: 3.5, keys: 0, thorns: 0, oilBottles: 2,
    theme: {
      wall: "#0e3b39", wallLight: "#1e6b5e", wallDark: "#082826",
      floor: "#f2e3c2", floorShade: "#e3cda0", fog: "#263238",
      sky: "#2b4a5a", accent: "#ffb347",
    },
  },
  {
    name: "Fog Garden",
    cols: 27, rows: 19, seed: 2719,
    lantern: 3.1, keys: 0, thorns: 0, oilBottles: 3,
    theme: {
      wall: "#123f36", wallLight: "#2a7a5c", wallDark: "#0a2a24",
      floor: "#eef0d2", floorShade: "#d8dcb2", fog: "#2c3a42",
      sky: "#33475c", accent: "#ffb347",
    },
  },
  {
    name: "The Locked Court",
    cols: 31, rows: 21, seed: 1067,
    lantern: 3.0, keys: 1, thorns: 0, oilBottles: 3,
    theme: {
      wall: "#143c34", wallLight: "#256d57", wallDark: "#0a2822",
      floor: "#f2e3c2", floorShade: "#e0c896", fog: "#263238",
      sky: "#2b4a5a", accent: "#ffb347",
    },
  },
  {
    name: "Thornwater",
    cols: 35, rows: 25, seed: 1001,
    lantern: 2.8, keys: 1, thorns: 26, oilBottles: 3,
    theme: {
      wall: "#2f5a78", wallLight: "#6fa3c4", wallDark: "#1d3d54",
      floor: "#e8b478", floorShade: "#cf9257", fog: "#1d2a36",
      sky: "#33566e", accent: "#e08a4c",
    },
  },
  {
    name: "The Sunken Heart",
    cols: 41, rows: 31, seed: 4131,
    lantern: 2.5, keys: 2, thorns: 44, oilBottles: 3,
    theme: {
      wall: "#0b2f33", wallLight: "#1a5a5e", wallDark: "#061e21",
      floor: "#ecd9ae", floorShade: "#d3b982", fog: "#1c2b33",
      sky: "#1e3448", accent: "#ffb347",
    },
  },
];

export function levelByIndex(index) {
  return MAZE_LEVELS[Math.max(0, Math.min(MAZE_LEVELS.length - 1, index))];
}
