import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, "..");

const bundles = [
  {
    name: "app",
    outFile: path.join(root, "app.js"),
    parts: [
      "src/app/00-preamble.js",
      "src/app/01-room-flow.js",
      "src/app/02-view-legacy.js",
      "src/app/03-board-legacy.js",
      "src/app/04-action-overrides.js",
      "src/app/05-view-final.js",
      "src/app/06-rules-lobby-final.js",
    ],
  },
  {
    name: "engine",
    outFile: path.join(root, "js/engine.js"),
    parts: [
      "src/engine/00-preamble.js",
      "src/engine/01-hearthstone-state.js",
      "src/engine/02-hearthstone-combat.js",
      "src/engine/03-ai-and-queue.js",
      "src/engine/04-localization-and-core.js",
      "src/engine/05-turn-loop-legacy.js",
      "src/engine/06-mid-resolution.js",
      "src/engine/07-final-card-flow.js",
      "src/engine/08-final-resolution-export.js",
    ],
  },
];

async function buildBundle(bundle) {
  const contents = await Promise.all(
    bundle.parts.map(async (relativePath) => {
      const filePath = path.join(root, relativePath);
      return readFile(filePath, "utf8");
    }),
  );

  await mkdir(path.dirname(bundle.outFile), { recursive: true });
  await writeFile(bundle.outFile, contents.join(""), "utf8");
  console.log(`built ${bundle.name}: ${bundle.parts.length} parts -> ${path.relative(root, bundle.outFile)}`);
}

await Promise.all(bundles.map(buildBundle));
