// Lumen Drift — make.fun entry program (Node 22, standard library only).
//
// The entry is a static arcade game in game/ plus its screenshots in
// screenshots/. This program hands it in: it copies both trees into the
// output directory and writes dossier.json there, the summary the judge
// reads, built by the kit's vendored library (vendor/makefun-game.ts).
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output directory is a mount point the grader owns: this program may
// write files and directories inside it, but must never remove, rename or
// recreate it. It starts empty in every grader run, so copying over it is
// enough, and both runs write the same bytes.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: at most 4 screenshots of 256 KiB,
// at most 993 files / 48 MiB under game/, paths under 1000 bytes, and a
// dossier text of at most 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const src = join(repoRoot, name);
  if (!existsSync(src)) {
    throw new Error(`main.ts: ${name}/ is missing from the repository`);
  }
  cpSync(src, join(outDir, name), { recursive: true });
}

mkdirSync(outDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// The grader reads /output as another user, so everything left there must
// be world-readable: files 0644, directories 0755. Fresh writes inherit
// the shell's umask, which may be tighter, so set the modes explicitly.
function makeWorldReadable(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      chmodSync(path, 0o755);
      makeWorldReadable(path);
    } else if (entry.isFile()) {
      chmodSync(path, 0o644);
    }
  }
}
if (process.exitCode !== 1) makeWorldReadable(outDir);
