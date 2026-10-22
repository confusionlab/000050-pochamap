# Pochamap

A daily puzzle adventure with Pochaco. The home page is a scrolling illustrated world: each calendar day has a circle, earlier puzzles stay playable, completed days collect a star, and seven upcoming days preview as locked circles.

## Daily behavior

- One new puzzle unlocks at midnight in Korea Standard Time (Asia/Seoul). The calendar refreshes at midnight, every 15 seconds, and when the tab becomes visible.
- Day 1 is the water puzzle on October 2, 2026, at 00:00 KST. No puzzle dates exist before launch. Before then, the map shows locked upcoming days and the launch time. Stars from earlier test dates are excluded.
- Daily rounds are saved through December 31, 2026: 91 puzzles from launch, including 70 upcoming rounds after October 22. Released rounds retain their original content; future boards are checked against earlier rounds to avoid exact repeats. Seven families rotate: number patterns, corridor mazes, number machines, picture equations, small Sudoku, solid 3D block stacks, and keys-and-doors mazes. Dates after the saved queue continue to generate deterministically.
- Completed dates persist in this browser's localStorage (`pochamap.daily.v1`) and sync between tabs. There are no accounts or cross-device sync. An unfinished board starts fresh when reopened.
- Unlocking is a client-side calendar feature; it is not a server-enforced access restriction.
- Numbers use fixed single-digit input holders. Given number tiles and physical pieces use drag/tap controls. Mazes support continuous dragging and keyboard movement. Block stacks use Three.js.

## Development and verification

```sh
npm install
npm run dev
npm run build
```

The model checks use Node.js 24:

```sh
npx --yes --package=node@24 node scripts/verify-daily-puzzles.ts
npx --yes --package=node@24 node scripts/verify-visual-puzzles.ts
```

The daily checks cover the saved queue's date coverage, unchanged released rounds, future-board uniqueness, and 730 daily rounds with independent arithmetic answers, unique Sudoku solutions, maze/key reachability, launch-date and KST midnight unlocks, progress validation, and streak counting. Browser verification also completes the daily families, reloads saved stars, checks future locks, and exercises phone layouts and a midnight transition.

## Files

`src/JourneyPage.tsx` renders the map and persists progress. `src/DailyPuzzles.ts` owns the date schedule and deterministic generators. `src/DailyPuzzleQueue.ts` stores the saved rounds through year end. `npm run generate:queue` (Node 24) reproduces this queue, preserving the rounds through October 22 and rerolling exact future-board duplicates. `src/DailyDialog.tsx` opens each day with the existing game controls. `src/journey.css` styles the daily page.

`/admin` shows the exact daily schedule by month, beginning October 2, 2026. Any future month can be selected; Preview opens that date's generated puzzle without awarding stars or changing player progress. This page is publicly accessible by URL and has no authentication. `vercel.json` supports direct navigation and refreshes on `/admin`.

The original testing gallery remains available at `/?view=lab`. It retains 22 demos with 17 variation-ready types and five demos saved for later. [VARIATIONS.md](VARIATIONS.md) records the broader generation catalog; the daily schedule starts with the water puzzle, then uses the seven implemented families above.

The supplied characters are optimized WebP files in `public/characters`. The illustrated map and star reward were generated with the built-in imagegen tool. [IMAGE_ASSETS.md](IMAGE_ASSETS.md) contains their exact prompts and saved paths; originals are retained under `output/imagegen`.

The user-supplied Pochaco/lightbulb artwork is used for favicons, site logos, link previews, and Apple/PWA home-screen icons. [ICONS.md](ICONS.md) records the exports. The web manifest launches `/` in standalone mode; no offline cache is configured.

## Deployment

Vercel project: `0050-pochamap`, team `confusionlab`. Vite build command: `npm run build`; output: `dist`. No environment variables are required. Production: https://0050-pochamap.vercel.app.

The lab’s Make a number (including Make 24) uses a reusable target-number generator. New puzzle gives another solvable four-tile round with a fresh target; Reset keeps the same target and numbers. Drag or tap number and sign tiles into the line, reorder them, and return tiles to the tray. Each given tile is used once, including repeated values. The target can be configured in `targetPuzzle(base, seed, target)`; the daily rotation stays unchanged.

Run `npm run verify:target` with Node 24 for generated target puzzles, including repeated tiles and exact fractional solutions.
