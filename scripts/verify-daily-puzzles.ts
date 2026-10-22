import assert from 'node:assert/strict';
import { addDays, cleanProgress, dailyPuzzle, dayKeyAt, dayIndex, generateDailyPuzzle, JOURNEY_START, nextUnlockAt, streakFor, sudokuSolutions } from '../src/DailyPuzzles.ts';
import { QUEUE_END, QUEUE_PRESERVE_THROUGH, queuedPuzzles } from '../src/DailyPuzzleQueue.ts';
import { makeMaze } from '../src/MazeModel.ts';
import { puzzleFingerprint } from './daily-puzzle-fingerprint.ts';

assert.equal(QUEUE_END, '2026-12-31');
assert.equal(queuedPuzzles.length, dayIndex(QUEUE_END) + 1, 'Saved queue must cover every date from launch through year end');
const seenBoards = new Set<string>();
for (const [index, puzzle] of queuedPuzzles.entries()) {
  const date = addDays(JOURNEY_START, index);
  assert.equal(puzzle.round!.dateKey, date, 'Queue dates must be ordered without gaps or duplicates');
  assert.deepEqual(dailyPuzzle(date), puzzle, 'The daily map and admin must use the saved round');
  if (date <= QUEUE_PRESERVE_THROUGH) assert.deepEqual(puzzle, JSON.parse(JSON.stringify(generateDailyPuzzle(date))), 'Already released rounds must keep their original content');
  const fingerprint = puzzleFingerprint(puzzle);
  if (date > QUEUE_PRESERVE_THROUGH) assert(!seenBoards.has(fingerprint), `Future board repeats an earlier puzzle: ${date}`);
  seenBoards.add(fingerprint);
}
assert.deepEqual(dailyPuzzle(addDays(QUEUE_END, 1)), generateDailyPuzzle(addDays(QUEUE_END, 1)), 'Automatic daily generation continues after the queue');
const mutable = dailyPuzzle('2026-12-31');
mutable.visual.push('changed');
mutable.round!.seed = 0;
assert.deepEqual(dailyPuzzle('2026-12-31'), queuedPuzzles.at(-1), 'Opening or resetting a round cannot mutate the saved queue');
console.log(`${queuedPuzzles.length} saved rounds cover launch through ${QUEUE_END}, with no repeated future boards and unchanged released rounds.`);

const families = new Set<number>();
for (let day = 0; day < 730; day++) {
  const date = addDays(JOURNEY_START, day), p = dailyPuzzle(date);
  assert.deepEqual(p, dailyPuzzle(date), 'Reopening a date must keep its puzzle');
  families.add(p.id);
  if (p.id === 9) {
    const sequence = p.visual[0].split(',').slice(0, -1).map(Number);
    const jumps = sequence.slice(1).map((n, i) => n - sequence[i]);
    const growth = jumps[1] - jumps[0];
    assert(jumps.every((n, i) => n === jumps[0] + i * growth));
    assert.equal(Number(p.answer), sequence.at(-1)! + jumps.at(-1)! + growth);
  } else if (p.id === 6) {
    const examples = p.visual.slice(0, 3).map(line => line.split('→').map(Number));
    const copies = (examples[1][1] - examples[0][1]) / (examples[1][0] - examples[0][0]);
    const extra = examples[0][1] - copies * examples[0][0];
    assert(examples.every(([a, b]) => a * copies + extra === b));
    assert.equal(Number(p.answer), Number(p.visual[3].split('→')[0]) * copies + extra);
  } else if (p.id === 10) {
    const first = Number(p.visual[0].split('=')[1]) / 2;
    const second = Number(p.visual[1].split('=')[1]) - first;
    assert.equal(Number(p.answer), second * 2);
  } else if (p.id === 11) {
    const initial = p.round!.gridInitial!, solutions = sudokuSolutions(initial);
    assert.equal(solutions.length, 1, 'Daily number grids need one solution');
    assert(initial.filter(n => !n).length >= 6);
    const answer = solutions[0];
    for (let r = 0; r < 4; r++) {
      assert.equal(new Set(answer.slice(r * 4, r * 4 + 4)).size, 4);
      assert.equal(new Set(answer.filter((_, i) => i % 4 === r)).size, 4);
    }
    for (let r = 0; r < 4; r += 2) for (let c = 0; c < 4; c += 2) assert.equal(new Set([answer[r*4+c],answer[r*4+c+1],answer[(r+1)*4+c],answer[(r+1)*4+c+1]]).size,4);
  } else if (p.id === 22) {
    const heights = p.round!.blockHeights!;
    assert.equal(Number(p.answer), heights.flat().reduce((a, b) => a + b, 0));
    assert(heights.flat().every(n => n >= 1 && n <= 3));
  } else if (p.id === 15 || p.id === 16) {
    const maze = makeMaze(p.round!.seed, p.id === 16), queue = [[0,0]], seen = new Set(['0:0']);
    // Verify actual route complexity independently of the generator's selection.
    const parents = new Map([[0, 0]]), rooms = [0];
    for (const room of rooms) for (const next of maze.links[room]) if (!parents.has(next)) {
      parents.set(next, room); rooms.push(next);
    }
    const path = [maze.goal];
    while (path.at(-1) !== 0) path.push(parents.get(path.at(-1)!)!);
    path.reverse();
    assert.equal(rooms.length, maze.size * maze.size, 'All corridors must be connected');
    assert(path.length - 1 >= 54, 'No short direct route to the exit');
    assert(path.slice(1, -1).filter(room => maze.links[room].length >= 3).length >= 25, 'Route needs frequent decisions, not a highway');
    assert(maze.links.filter(next => next.length >= 3).length >= 75, 'Branches must cover the whole maze');
    const passages = maze.links.reduce((sum, next) => sum + next.length, 0) / 2;
    assert(passages - rooms.length + 1 >= 24, 'Braided maze needs multiple independent loops');
    // Neither mandatory door may be bypassed through the new loops.
    for (const gate of maze.doors) {
      const reached = new Set([0]), todo = [0];
      for (const room of todo) for (const next of maze.links[room]) {
        if (room === gate.a && next === gate.b || room === gate.b && next === gate.a || reached.has(next)) continue;
        reached.add(next); todo.push(next);
      }
      assert(!reached.has(maze.goal), 'Every locked gate must remain mandatory');
    }
    let solved = false;
    for (const [room, mask] of queue) {
      const found = maze.keys.reduce((m, keyRoom, i) => keyRoom === room ? m | 1 << i : m, mask);
      if (room === maze.goal && found === (1 << maze.keys.length) - 1) { solved = true; break; }
      for (const next of maze.links[room]) {
        const gate = maze.doors.find(d => d.a === room && d.b === next || d.b === room && d.a === next);
        if (gate && !(found & 1 << gate.key)) continue;
        const state = `${next}:${found}`;
        if (!seen.has(state)) { seen.add(state); queue.push([next,found]); }
      }
    }
    assert(solved, 'Keys must be reachable before their doors');
  }
}
assert.equal(families.size, 8);
for (const id of [1, 3, 13, 14, 17, 18, 21]) assert(!families.has(id), `Removed type ${id} must never appear in the daily schedule`);
assert.equal(dayIndex(JOURNEY_START), 0);
assert.equal(dailyPuzzle(JOURNEY_START).id, 26, 'Day 1 is the water puzzle');
for (const key of ['2026-09-01', '2026-10-01']) assert.throws(() => dailyPuzzle(key), /Invalid puzzle date/);
assert.equal(dayKeyAt(Date.parse('2026-10-01T14:59:59.999Z')), '2026-10-01');
assert.equal(dayKeyAt(Date.parse('2026-10-01T15:00:00.000Z')), JOURNEY_START);
assert.equal(nextUnlockAt('2026-10-01'), Date.parse('2026-10-01T15:00:00.000Z'));
assert.equal(new Set(Array.from({length:7}, (_, i) => dailyPuzzle(addDays('2026-10-02', i)).id)).size, 7);
for (const date of ['2026-10-01','2027-03-13','2027-03-14','2026-10-31','2026-11-01']) {
  const unlock = nextUnlockAt(date);
  assert.equal(dayKeyAt(unlock - 1), date);
  assert.equal(dayKeyAt(unlock), addDays(date, 1));
}
for (const date of ['2027-03-13', '2027-03-14', '2026-10-31', '2026-11-01']) {
  assert.equal(nextUnlockAt(addDays(date, 1)) - nextUnlockAt(date), 24 * 60 * 60 * 1000, 'KST has 24-hour days throughout the year');
}
assert.deepEqual(cleanProgress({version:1,completed:['2026-09-29','2026-10-01','2026-10-02','2026-10-02','2026-10-03','2026-10-04','2026-10-99','bad']},'2026-10-03'),['2026-10-02','2026-10-03']);
assert.deepEqual(cleanProgress({version:1,completed:['2026-09-29','2026-10-01','2026-10-02']},'2026-10-01'),[]);
assert.equal(streakFor(['2026-10-02','2026-10-03'],'2026-10-04'),2);
assert.equal(streakFor(['2026-10-02','2026-10-04','2026-10-05'],'2026-10-05'),2);
assert.equal(streakFor(['2026-10-02'],'2026-10-04'),0);
console.log('730 deterministic rounds across eight families pass independent answer, unique-grid, maze/key reachability checks. Water puzzle launches October 2; KST midnight unlocks, pre-launch exclusion, progress validation and streaks pass.');
