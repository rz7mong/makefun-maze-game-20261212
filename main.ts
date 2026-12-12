// LANTERNFALL hand-in: copy the static game and its screenshots into the
// output directory, then write dossier.json with the vendored make.fun
// library. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
// The output directory itself is never removed (it is a mount in the
// grader); only the entries inside it are cleared before copying.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

const repoDir = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Caps the scorer applies: dossier text budget, up to four screenshots of
// at most 256 KiB each, and the game tree file/byte/path limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

export function handInGameAndDossier(): void {
  mkdirSync(outputDir, { recursive: true });
  // Clear only what is inside the output directory, never the directory.
  for (const entry of readdirSync(outputDir)) {
    rmSync(join(outputDir, entry), { recursive: true, force: true });
  }
  cpSync(join(repoDir, "game"), join(outputDir, "game"), { recursive: true });
  mkdirSync(join(outputDir, "screenshots"), { recursive: true });
  if (existsSync(join(repoDir, "screenshots"))) {
    cpSync(join(repoDir, "screenshots"), join(outputDir, "screenshots"), { recursive: true });
  }
  try {
    writeFileSync(join(outputDir, "dossier.json"), buildDossier(outputDir, caps));
    console.log("LANTERNFALL handed in: game, screenshots and dossier.json written to " + outputDir);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error("Dossier refused: " + err.message);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

handInGameAndDossier();
