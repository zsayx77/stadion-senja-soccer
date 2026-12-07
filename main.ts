// Stadion Senja — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ into /output and
// writes /output/dossier.json, the summary the judge reads, with the
// vendored make.fun library. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the bytes; the rest
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; game/ over 993 files or 48 MiB, or a path over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Pre-flight: fail early with a plain message when a hand-in part is missing,
// instead of letting buildDossier report a bare directory listing.
function mustExist(path: string, what: string): void {
  if (!existsSync(path)) {
    console.error(`main.ts: ${what} is missing at ${path}`);
    process.exitCode = 1;
    throw new Error(`missing ${what}`);
  }
}

try {
  mustExist(join(here, 'game', 'index.html'), 'game/index.html');
  mustExist(join(here, 'screenshots'), 'screenshots/');
  mustExist(join(here, 'vendor', 'makefun-game.ts'), 'vendor/makefun-game.ts');
} catch {
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const bytes = statSync(join(out, 'dossier.json')).size;
  console.log(`Stadion Senja: dossier.json written to ${out} (${bytes} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: no dossier.json written: ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
