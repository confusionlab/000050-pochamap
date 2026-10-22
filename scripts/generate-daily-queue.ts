import { writeFileSync } from 'node:fs';
import { addDays, generateDailyPuzzle, JOURNEY_START } from '../src/DailyPuzzles.ts';
import { QUEUE_END, QUEUE_PRESERVE_THROUGH } from '../src/DailyPuzzleQueue.ts';
import type { Puzzle } from '../src/data.ts';
import { puzzleFingerprint } from './daily-puzzle-fingerprint.ts';

const rounds: Puzzle[] = [], seen = new Set<string>();
let refreshed = 0;
for (let date = JOURNEY_START; date <= QUEUE_END; date = addDays(date, 1)) {
  let variation = 0, puzzle = generateDailyPuzzle(date), fingerprint = puzzleFingerprint(puzzle);
  while (date > QUEUE_PRESERVE_THROUGH && seen.has(fingerprint)) {
    if (++variation > 1000) throw new Error(`Could not find a fresh puzzle for ${date}`);
    puzzle = generateDailyPuzzle(date, variation);
    fingerprint = puzzleFingerprint(puzzle);
  }
  if (variation) refreshed++;
  seen.add(fingerprint);
  rounds.push(puzzle);
}
writeFileSync(new URL('../src/DailyPuzzleQueue.ts', import.meta.url),
  `// Saved daily rounds. Regenerate with npm run generate:queue using Node 24.\n` +
  `import type { Puzzle } from "./data.ts";\n\n` +
  `export const QUEUE_END = ${JSON.stringify(QUEUE_END)};\n` +
  `export const QUEUE_PRESERVE_THROUGH = ${JSON.stringify(QUEUE_PRESERVE_THROUGH)};\n` +
  `export const queuedPuzzles: Puzzle[] = [\n${rounds.map(puzzle => `  ${JSON.stringify(puzzle)}`).join(',\n')}\n];\n`);
console.log(`Saved ${rounds.length} daily puzzles through ${QUEUE_END}; refreshed ${refreshed} repeated future boards.`);
