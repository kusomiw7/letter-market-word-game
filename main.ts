// Letter Market — the hand-in program for the make.fun word-game bounty.
// Node 22, standard library only. It takes the game in this folder (game/,
// plain static files a desktop browser opens offline) and the screenshots in
// screenshots/, copies both into the output directory, and writes the
// dossier.json the judge reads, using the vendored make.fun library.
//
// Run it locally before submitting; in the grader's container the output
// directory is /output, anywhere else MAKEFUN_OUTPUT_DIR stands in for it:
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readSync,
  readdirSync,
  writeFileSync,
  type Dirent,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// The folder this file lives in, and where the hand-in goes.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const destDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// ---- copy the entry into place ----

mkdirSync(destDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(destDir, 'game'), { recursive: true });
mkdirSync(join(destDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(destDir, 'screenshots'), { recursive: true });
}

// ---- the scorer's caps, from the bounty's gate.json ----
// Only text_max_bytes changes the dossier's bytes; the rest make this
// program refuse exactly where the scorer would refuse.
const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(destDir, 'dossier.json'), buildDossier(destDir, limits));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalText(destDir, limits, err));
  process.exitCode = 1;
}

// ---- explaining a refusal ----
// buildDossier stops at the first thing it refuses; the walk below covers
// the same ground and lists everything it would object to, so one local run
// shows all of it at once instead of one refusal per run.

const pretty = (n: number): string => n.toLocaleString('en-US');

function isDirectory(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function collectProblems(dest: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const maxEntries = caps.game_max_files ?? Infinity;
  const maxGameBytes = caps.game_max_bytes ?? Infinity;
  const maxPathBytes = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;

  // --- game/ ---
  const gameDir = join(dest, 'game');
  if (!isDirectory(gameDir)) {
    problems.push('game/ is missing or not a directory (it holds the static files, index.html at its root)');
  } else {
    let entries = 0;
    let totalBytes = 0;
    let indexFound = false;
    let indexIsDir = false;
    let indexBytes = 0;
    const tooLong: string[] = [];
    const perTop = new Map<string, number>();
    const stack: string[] = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      const dirPath = rel === '' ? gameDir : join(gameDir, rel);
      let listed: Dirent[];
      try {
        listed = readdirSync(dirPath, { withFileTypes: true });
      } catch {
        problems.push(`game/${rel === '' ? '' : `${rel}/`} cannot be read`);
        continue;
      }
      for (const entry of listed) {
        const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(relPath) > maxPathBytes) {
          tooLong.push(`game/${relPath} is a path of ${pretty(Buffer.byteLength(relPath))} bytes (max ${pretty(maxPathBytes)})`);
        }
        entries++;
        const top = relPath.split('/')[0]!;
        if (rel !== '') perTop.set(top, (perTop.get(top) ?? 0) + 1);
        let st;
        try {
          st = lstatSync(join(gameDir, relPath));
        } catch {
          problems.push(`game/${relPath} cannot be read`);
          continue;
        }
        if (st.isDirectory()) {
          if (relPath === 'index.html') indexIsDir = true;
          stack.push(relPath);
        } else if (st.isFile()) {
          totalBytes += st.size;
          if (relPath === 'index.html') {
            indexFound = true;
            indexBytes = st.size;
          }
        } else {
          problems.push(`game/${relPath} is a symbolic link or special file (game/ holds plain files and directories only)`);
        }
      }
    }
    problems.push(...tooLong.slice(0, 5));
    if (tooLong.length > 5) problems.push(`... and ${pretty(tooLong.length - 5)} more paths under game/ over ${pretty(maxPathBytes)} bytes`);
    if (entries > maxEntries) {
      const biggest = [...perTop.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([top, count]) => `game/${top}/ (${pretty(count)})`);
      problems.push(`game/ has ${pretty(entries)} files and directories (max ${pretty(maxEntries)})${biggest.length > 0 ? `; the most in ${biggest.join(', ')}` : ''}`);
    }
    if (totalBytes > maxGameBytes) {
      problems.push(`game/'s files come to ${pretty(totalBytes)} bytes (max ${pretty(maxGameBytes)})`);
    }
    if (indexIsDir) problems.push('game/index.html is a directory, not the page');
    else if (!indexFound) problems.push("game/index.html is missing (the page a browser opens, at game/'s root)");
    else if (indexBytes > INDEX_HTML_MAX_BYTES) problems.push(`game/index.html is ${pretty(indexBytes)} bytes (max ${pretty(INDEX_HTML_MAX_BYTES)})`);
  }

  // --- screenshots/ ---
  const shotsDir = join(dest, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDirectory(shotsDir)) {
    problems.push('screenshots/ is missing or not a directory (it holds the PNG or JPEG screenshots, the first by name the cover)');
  } else {
    let listed: Dirent[];
    try {
      listed = readdirSync(shotsDir, { withFileTypes: true });
    } catch {
      listed = [];
      problems.push('screenshots/ cannot be read');
    }
    const shots = listed
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) problems.push(`screenshots/ has ${pretty(shots.length)} files (max ${pretty(maxShots)}): ${shots.join(', ')}`);
    const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const shotPath = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      let size = 0;
      try {
        size = lstatSync(shotPath).size;
      } catch {
        problems.push(`screenshots/${name} cannot be read`);
        continue;
      }
      if (size > maxShotBytes) problems.push(`screenshots/${name} is ${pretty(size)} bytes (max ${pretty(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(shotPath, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngHead);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        problems.push(`screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  return problems;
}

function refusalText(dest: string, caps: DossierCaps, err: Error): string {
  let problems: string[] = [];
  try {
    problems = collectProblems(dest, caps);
  } catch {
    // A file that vanished mid-walk: buildDossier's own words below still say what it refused.
  }
  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  const count = problems.length === 1 ? '1 reason' : `${problems.length} reasons`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${count}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
