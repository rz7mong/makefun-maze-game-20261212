// Local development server for LANTERNFALL: serves the static game folder
// so the maze can be played at http://localhost:8080 with no build step.
// Node standard library only; not used by the grader hand-in (main.ts).
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const gameDir = fileURLToPath(new URL("./game/", import.meta.url));
const port = Number(process.env.PORT ?? 8080);

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

export function serveGameLocally(): void {
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? "/", "http://localhost");
      const relative = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
      const safePath = normalize(relative).replace(/^(\.\.[/\\])+/, "");
      const filePath = join(gameDir, safePath);
      if (!filePath.startsWith(gameDir)) {
        response.writeHead(403).end("Forbidden");
        return;
      }
      const body = await readFile(filePath);
      response.writeHead(200, {
        "Content-Type": CONTENT_TYPES[extname(filePath)] ?? "application/octet-stream",
        "Cache-Control": "no-store",
      });
      response.end(body);
    } catch {
      response.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
    }
  });
  server.listen(port, () => {
    console.log("LANTERNFALL at http://localhost:" + port + " (Ctrl+C to stop)");
  });
}

serveGameLocally();
