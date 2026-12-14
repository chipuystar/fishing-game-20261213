// Neon Lagoon entrypoint: hand the static game and its screenshots to the
// grader. Copies game/ and screenshots/ beside this file into the output
// directory (MAKEFUN_OUTPUT_DIR locally, /output in the grader) and writes
// dossier.json with the kit's vendored buildDossier, byte for byte.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function handIn(): void {
  // Fail loudly locally rather than handing the grader an empty game.
  for (const required of ['game/index.html', 'game/src/main.js', 'screenshots']) {
    if (!existsSync(join(root, required))) {
      throw new Error(`Neon Lagoon: missing ${required} beside main.ts`);
    }
  }
  mkdirSync(out, { recursive: true });
  cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(root, 'screenshots'))) {
    cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Neon Lagoon handed in: dossier.json ${dossier.length} bytes`);
}

handIn();
