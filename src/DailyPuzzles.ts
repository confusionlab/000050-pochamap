import { puzzles, type Puzzle } from "./data.ts";
import { queuedPuzzles } from "./DailyPuzzleQueue.ts";

const queueByDate = new Map(queuedPuzzles.map(puzzle => [puzzle.round!.dateKey, puzzle]));

export const JOURNEY_START = "2026-10-02";
export const JOURNEY_TIME_ZONE = "Asia/Seoul";
const DAY = 86_400_000;
const dateFormatter = new Intl.DateTimeFormat("en-CA", { timeZone: JOURNEY_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

export function dayKeyAt(time: number = Date.now()): string {
  const parts = dateFormatter.formatToParts(time);
  const part = (type: string) => parts.find(p => p.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export const addDays = (key: string, count: number) => new Date(Date.parse(`${key}T12:00:00Z`) + count * DAY).toISOString().slice(0, 10);
export const dayIndex = (key: string) => Math.round((Date.parse(`${key}T12:00:00Z`) - Date.parse(`${JOURNEY_START}T12:00:00Z`)) / DAY);
export function nextUnlockAt(key: string): number {
  let low = Date.parse(`${key}T00:00:00Z`), high = low + 2 * DAY;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (dayKeyAt(middle) <= key) low = middle;
    else high = middle;
  }
  return high;
}
export function formatDay(key: string, full = false): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: full ? "long" : "short", day: "numeric", ...(full ? { year: "numeric" } as const : {}) }).format(new Date(`${key}T12:00:00Z`));
}
function seedFor(key: string): number {
  let seed = 2166136261;
  for (const character of key) seed = Math.imul(seed ^ character.charCodeAt(0), 16777619);
  return seed >>> 0;
}
function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function shuffle<T>(values: T[], roll: () => number): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Count at most two solutions. This makes clue removal safe for a daily board.
export function sudokuSolutions(initial: number[], limit = 2): number[][] {
  const board = [...initial], solutions: number[][] = [];
  const visit = () => {
    const i = board.indexOf(0);
    if (i < 0) { solutions.push([...board]); return; }
    const row = Math.floor(i / 4), column = i % 4;
    for (let value = 1; value <= 4 && solutions.length < limit; value++) {
      const allowed = board.every((n, j) => n !== value || !(Math.floor(j / 4) === row || j % 4 === column || Math.floor(j / 8) === Math.floor(row / 2) && Math.floor(j % 4 / 2) === Math.floor(column / 2)));
      if (allowed) { board[i] = value; visit(); board[i] = 0; }
    }
  };
  visit();
  return solutions;
}
const rotation = [9, 15, 6, 10, 11, 22, 16];

export function dailyPuzzle(key: string): Puzzle {
  const queued = queueByDate.get(key);
  return queued ? structuredClone(queued) : generateDailyPuzzle(key);
}

// Keep the original date seed unless a future round needs a fresh board.
export function generateDailyPuzzle(key: string, variation = 0): Puzzle {
  const index = dayIndex(key);
  if (index < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(key) || addDays(key, 0) !== key) throw new Error("Invalid puzzle date");
  const id = index === 0 ? 26 : rotation[index % rotation.length], seed = seedFor(variation ? `${key}:${variation}` : key), roll = random(seed);
  const number = (low: number, high: number) => low + Math.floor(roll() * (high - low + 1));
  const p: Puzzle = { ...puzzles.find(p => p.id === id)!, round: { dateKey: key, seed } };
  if (id === 9) {
    const start = number(1, 8), firstStep = number(2, 5), growth = number(1, 3);
    const sequence = [start];
    for (let i = 0; i < 5; i++) sequence.push(sequence[i] + firstStep + i * growth);
    p.visual = [`${sequence.slice(0, 5).join(", ")}, ?`];
    p.answer = String(sequence[5]);
    p.hint = "Look at how much you add between each pair of numbers.";
    p.explanation = `The jumps grow by ${growth} each time. The next jump is ${firstStep + 4 * growth}, so ${sequence[4]} + ${firstStep + 4 * growth} = ${p.answer}.`;
  } else if (id === 6) {
    const copies = number(2, 4), extra = number(1, 6), inputs = shuffle([1, 2, 3, 4, 5, 6], roll).slice(0, 3).sort((a, b) => a - b), question = number(7, 9);
    p.visual = [...inputs.map(n => `${n} → ${n * copies + extra}`), `${question} → ?`];
    p.task = "Find what the machine does. What comes out for the last number?";
    p.answer = String(question * copies + extra);
    p.hint = `Try adding ${copies} copies of the first number, then a little more.`;
    p.explanation = `${copies} copies of ${question}, then ${extra} more: ${question} × ${copies} + ${extra} = ${p.answer}.`;
  } else if (id === 10) {
    const a = number(3, 9), b = number(3, 9);
    p.visual = [`□ + □ = ${2 * a}`, `△ + □ = ${a + b}`];
    p.answer = String(2 * b);
    p.hint = "Two matching friends have the same number. Find one first.";
    p.explanation = `Bored is ${a}. Upalupa is ${b}. Two Upalupas make ${b} + ${b} = ${2 * b}.`;
  } else if (id === 11) {
    const digits = shuffle([1, 2, 3, 4], roll);
    const bands = shuffle([0, 1], roll), stacks = shuffle([0, 1], roll);
    const rows = bands.flatMap(band => shuffle([band * 2, band * 2 + 1], roll));
    const columns = stacks.flatMap(stack => shuffle([stack * 2, stack * 2 + 1], roll));
    const offsets = [0, 2, 1, 3];
    const initial = rows.flatMap(row => columns.map(column => digits[(offsets[row] + column) % 4]));
    let removed = 0;
    for (const i of shuffle(Array.from({ length: 16 }, (_, i) => i), roll)) {
      const value = initial[i]; initial[i] = 0;
      if (sudokuSolutions(initial).length !== 1) initial[i] = value;
      else removed++;
      if (removed >= 8) break;
    }
    p.round!.gridInitial = initial;
  } else if (id === 22) {
    const heights = Array.from({ length: 3 }, (_, z) => Array.from({ length: 3 }, (_, x) => x === 1 && z === 1 ? number(2, 3) : number(1, 2)));
    p.round!.blockHeights = heights;
    p.answer = String(heights.flat().reduce((sum, n) => sum + n, 0));
    p.explanation = `There are ${p.answer} blocks, including the ones hiding underneath.`;

  }
  return p;
}

export const PROGRESS_KEY = "pochamap.daily.v1";
export function cleanProgress(value: unknown, today: string): string[] {
  if (!value || typeof value !== "object" || !("version" in value) || value.version !== 1 || !("completed" in value) || !Array.isArray(value.completed)) return [];
  return [...new Set(value.completed.filter((key): key is string => typeof key === "string" && /^\d{4}-\d{2}-\d{2}$/.test(key) && key >= JOURNEY_START && key <= today && Number.isFinite(Date.parse(`${key}T12:00:00Z`)) && addDays(key, 0) === key))].sort();
}
export function streakFor(completed: string[], today: string): number {
  const solved = new Set(completed);
  let key = solved.has(today) ? today : addDays(today, -1), streak = 0;
  while (solved.has(key)) { streak++; key = addDays(key, -1); }
  return streak;
}
