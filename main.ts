import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Only repository files enter the artifact. No clocks, randomness, network or build tools.
const repository = dirname(fileURLToPath(import.meta.url));
const destination = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
if (destination === repository) throw new Error('Choose an output directory outside the repository root.');
mkdirSync(destination, { recursive: true });
for (const folder of ['game', 'screenshots']) {
  cpSync(resolve(repository, folder), resolve(destination, folder), { recursive: true, force: true });
}
const dossier = buildDossier(destination, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(resolve(destination, 'dossier.json'), dossier);
console.log('BRINE//VECTOR: static game, four race photographs and canonical dossier delivered.');
