// The Midnight Observatory — make.fun entry tooling.
// Modes:
//   node main.ts          check, then build
//   node main.ts check    validate the static game + screenshots
//   node main.ts build    copy game/ into out/game/ and write out/dossier.json
// Node 22+, erasable TypeScript, standard library only.

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineGame, type GameManifest } from "./vendor/makefun-game.ts";

const root: string = dirname(fileURLToPath(import.meta.url));

const manifest: GameManifest = defineGame({
  title: "The Midnight Observatory",
  slug: "best-escape-room-game-20261221-1600",
  genre: "escape room",
  description:
    "A one-room point-and-click escape game. Locked in a night observatory, " +
    "you dig a brass key out of a fern, unscrew a vent, unlock a cedar cabinet, " +
    "and crack the exit keypad with a code hidden in plain sight: the hour and " +
    "minute the wall clock died, and the seven sisters in the painting. " +
    "Runs fully offline from static files — no network, no assets, no build step.",
  controls: [
    "Mouse: click objects in the room to examine them",
    "Mouse: click an inventory item to select it, then click where to use it",
    "Keyboard: 0-9 types on the exit keypad, Backspace deletes, Esc closes panels",
  ],
  walkthrough: [
    "Search the potted fern to find the brass key.",
    "Unlock the desk drawer: take the screwdriver and read the torn note.",
    "Unscrew the vent panel low on the bookshelf: take the iron key.",
    "Unlock the cedar cabinet: take the crank handle and read the star chart.",
    "Fit the crank to the telescope and count the Seven Sisters (7).",
    "The clock stopped at 4:17. Hour, minute, sisters: enter 4177 on the door keypad.",
  ],
});

const REQUIRED_GAME_FILES: string[] = ["game/index.html", "game/game.js", "game/style.css"];

function fail(message: string): never {
  console.error("check failed: " + message);
  process.exit(1);
}

function check(): void {
  for (const rel of REQUIRED_GAME_FILES) {
    if (!existsSync(join(root, rel))) fail("missing " + rel);
  }
  // The game must make zero network requests: no external URLs anywhere in game/.
  for (const name of readdirSync(join(root, "game"))) {
    const text: string = readFileSync(join(root, "game", name), "utf8");
    if (/https?:\/\//.test(text)) fail("external URL found in game/" + name);
    if (/(src|href)\s*=\s*["']\/\//.test(text)) fail("protocol-relative URL in game/" + name);
  }
  const indexHtml: string = readFileSync(join(root, "game/index.html"), "utf8");
  for (const ref of ["game.js", "style.css"]) {
    if (!indexHtml.includes(ref)) fail("game/index.html does not reference " + ref);
  }
  const shotsDir: string = join(root, "screenshots");
  const shots: string[] = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((n: string) => /\.jpe?g$/i.test(n)).sort()
    : [];
  if (shots.length < 3) fail("need at least 3 screenshots, found " + shots.length);
  for (const name of shots) {
    const bytes: Buffer = readFileSync(join(shotsDir, name));
    if (bytes.length < 1024 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
      fail("screenshots/" + name + " is not a real JPEG");
    }
  }
  console.log(
    "check ok: " + REQUIRED_GAME_FILES.length + " game files, no external URLs, " +
      shots.length + " screenshots (" + shots.join(", ") + ")",
  );
}

function build(): void {
  const outDir: string = join(root, "out");
  rmSync(join(outDir, "game"), { recursive: true, force: true }); // no stale files
  mkdirSync(outDir, { recursive: true });
  cpSync(join(root, "game"), join(outDir, "game"), { recursive: true });
  const shots: string[] = readdirSync(join(root, "screenshots"))
    .filter((n: string) => /\.jpe?g$/i.test(n))
    .sort()
    .map((n: string) => "screenshots/" + n);
  const dossier = {
    ...manifest,
    entry: "game/index.html",
    screenshots: shots,
    offline: true,
    networkRequests: 0,
  };
  writeFileSync(join(outDir, "dossier.json"), JSON.stringify(dossier, null, 2) + "\n");
  console.log("build ok: out/game/ copied, out/dossier.json written (" + shots.length + " screenshots)");
}

const mode: string = process.argv[2] ?? "all";
if (mode === "check") check();
else if (mode === "build") build();
else if (mode === "all") { check(); build(); }
else fail("unknown mode '" + mode + "' (use check, build, or no argument)");
