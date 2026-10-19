import {
  shapePuzzles,
  shapeStarts,
  solutionPositions,
  fits,
  area,
  transformed,
  bounds,
  intersection,
} from "../src/ShapeModel.ts";
import { mazeModels, canStand, center, type Maze } from "../src/MazeModel.ts";
import assert from "node:assert/strict";
import {
  mazeFloors,
  adjacent,
  slidingStart,
  mirrorPattern,
  mirrorTarget,
  lightsStart,
  toggleLights,
} from "../src/VisualPuzzleData.ts";
function mazeRoute(id: number) {
  const queue = [{ pos: 0, keys: 0, path: [0] }],
    seen = new Set(["0:0"]);
  for (let at = 0; at < queue.length; at++) {
    const s = queue[at];
    if (s.pos === 48) return s.path;
    for (const n of mazeFloors[id]) {
      if (!adjacent(s.pos, n, 7)) continue;
      const keys = s.keys,
        tag = `${n}:${keys}`;
      if (!seen.has(tag)) {
        seen.add(tag);
        queue.push({ pos: n, keys, path: [...s.path, n] });
      }
    }
  }
  throw Error("No maze solution");
}
function slideRoute() {
  const goal = [1, 2, 3, 4, 5, 6, 7, 8, 0],
    queue = [{ board: goal, path: [] as number[] }],
    seen = new Set([goal.join()]);
  for (let at = 0; at < queue.length; at++) {
    const s = queue[at];
    if (s.board.join() === slidingStart.join()) return [...s.path].reverse();
    const z = s.board.indexOf(0);
    for (let n = 0; n < 9; n++)
      if (adjacent(n, z, 3)) {
        const board = [...s.board],
          value = board[n];
        [board[n], board[z]] = [board[z], board[n]];
        const tag = board.join();
        if (!seen.has(tag)) {
          seen.add(tag);
          queue.push({ board, path: [...s.path, value] });
        }
      }
  }
  throw Error("No sliding solution");
}
function corridorRoute(m: Maze) {
  const todo = [{ room: 0, keys: 0, path: [0] }],
    seen = new Set(["0:0"]);
  for (let at = 0; at < todo.length; at++) {
    const s = todo[at];
    if (s.room === m.goal) return s.path;
    for (const room of m.links[s.room]) {
      const door = m.doors.find(
        (d) =>
          (d.a === room && d.b === s.room) || (d.b === room && d.a === s.room),
      );
      if (door && !(s.keys & (1 << door.key))) continue;
      const key = m.keys.indexOf(room),
        keys = key >= 0 ? s.keys | (1 << key) : s.keys,
        tag = `${room}:${keys}`;
      if (!seen.has(tag)) {
        seen.add(tag);
        todo.push({ room, keys, path: [...s.path, room] });
      }
    }
  }
  throw Error("No corridor maze solution");
}
const mazes = { 17: mazeRoute(17) },
  continuous = {
    15: corridorRoute(mazeModels[15]),
    16: corridorRoute(mazeModels[16]),
  };
assert(continuous[15].length - 1 >= 40);
assert(continuous[16].length - 1 >= 50);
assert(mazes[17].length - 1 >= 25);
for (const m of Object.values(mazeModels)) {
  for (let i = 0; i < m.size * m.size; i++) assert(canStand(m, center(i, m.size), [0, 1]));
  assert(!canStand(m, { x: -1, y: -1 }, [0, 1]));
  for (const d of m.doors) {
    const a = center(d.a, m.size),
      b = center(d.b, m.size),
      mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    assert(!canStand(m, mid, []));
    assert(canStand(m, mid, [d.key]));
  }
}
const sliding = slideRoute();
assert(sliding.length >= 12, `Sliding needs only ${sliding.length} moves`);
assert.equal(mirrorPattern.length, 25);
assert(mirrorPattern.some((n, i) => n !== mirrorTarget[i]));
assert.equal(new Set(mirrorPattern).size, 4);
let minimum = 17,
  lightSolution: number[] = [];
for (let mask = 0; mask < 65536; mask++) {
  const taps = Array.from({ length: 16 }, (_, i) => i).filter(
    (i) => mask & (1 << i),
  );
  if (taps.length >= minimum) continue;
  if (taps.reduce(toggleLights, lightsStart).every((n) => !n)) {
    minimum = taps.length;
    lightSolution = taps;
  }
}
assert(minimum >= 5, `Lights need only ${minimum} taps`);
const solutions = {
  mazes,
  continuous,
  sliding,
  shapes: Object.fromEntries(
    Object.entries(shapePuzzles).map(([id, puzzle]) => [
      id,
      solutionPositions(puzzle),
    ]),
  ),
  lights: lightSolution,
};
for (const [id, puzzle] of Object.entries(shapePuzzles)) {
  const solution = solutionPositions(puzzle);
  assert(
    solution.every((p, i) => fits(puzzle, solution, i, p)),
    `Shape puzzle ${id} does not fit`,
  );
  assert(
    Math.abs(
      puzzle.shapes.reduce((sum, p) => sum + area(p.polygon), 0) -
        puzzle.target.width * puzzle.target.height,
    ) < 1e-8,
  );
  for (const [i, shape] of puzzle.shapes.entries())
    for (let turn = 0; turn < 8; turn++)
      assert(
        Math.abs(
          area(transformed(shape, { x: 0, y: 0, turn, fitted: false })) -
            area(shape.polygon),
        ) < 1e-8,
        "Rotation changed size",
      );
  const starts = shapeStarts[id];
  for (let i = 0; i < starts.length; i++) {
    const poly = transformed(puzzle.shapes[i], starts[i]),
      b = bounds(poly);
    assert(
      b.left >= 0 &&
        b.right <= puzzle.width &&
        b.top >= 0 &&
        b.bottom <= puzzle.height,
    );
    for (let j = 0; j < i; j++)
      assert(
        area(intersection(poly, transformed(puzzle.shapes[j], starts[j]))) <
          1e-8,
        "Starting shapes overlap",
      );
  }
  const overlap = solution.map((p) => ({ ...p }));
  overlap[1] = { ...overlap[0] };
  assert(!fits(puzzle, overlap, 1, overlap[1]), "Overlapping shapes accepted");
}
console.log(JSON.stringify(solutions, null, 2));
console.error(
  `Verified: maze paths ${[continuous[15].length - 1, continuous[16].length - 1, mazes[17].length - 1].join(", ")} moves; sliding ${sliding.length}; lights ${minimum}. Both shape boxes can be filled.`,
);
