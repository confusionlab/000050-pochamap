export type Point = { x: number; y: number };
export type Wall = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  key?: number;
};
export type Maze = {
  size: number;
  links: number[][];
  walls: Wall[];
  keys: number[];
  doors: { a: number; b: number; key: number }[];
  goal: number;
};
function shortestRoute(links: number[][], start: number, finish: number) {
  const parents = new Int16Array(links.length).fill(-1), queue = [start];
  parents[start] = start;
  for (const room of queue) {
    if (room === finish) break;
    for (const next of links[room]) if (parents[next] === -1) {
      parents[next] = room; queue.push(next);
    }
  }
  if (parents[finish] === -1) return [];
  const route = [finish];
  while (route[route.length - 1] !== start) route.push(parents[route[route.length - 1]]);
  return route.reverse();
}

export function makeMaze(seed: number, withKeys = false): Maze {
  const size = 16, count = size * size, goal = count - 1;
  let randomState = seed;
  const random = () => {
    randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
    return randomState / 4294967296;
  };
  function shuffle<T>(values: T[]) {
    const result = [...values];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  const neighbors = Array.from({ length: count }, (_, room) => [
    room % size > 0 ? room - 1 : -1,
    room % size < size - 1 ? room + 1 : -1,
    room >= size ? room - size : -1,
    room < count - size ? room + size : -1,
  ].filter(next => next >= 0));
  const edges = neighbors.flatMap((next, room) => next.filter(n => n > room).map(n => [room, n] as const));
  let links: number[][] = [], route: number[] = [], doors: Maze["doors"] = [], bestScore = -Infinity;
  for (let attempt = 0; attempt < 512; attempt++) {
    // Randomized Kruskal carves across the whole board, avoiding the obvious
    // long "river" corridors produced by depth-first backtracking.
    const candidate: number[][] = Array.from({ length: count }, () => []);
    const parents = Array.from({ length: count }, (_, room) => room);
    function root(room: number) {
      while (parents[room] !== room) {
        parents[room] = parents[parents[room]]; room = parents[room];
      }
      return room;
    }
    for (const [a, b] of shuffle(edges)) {
      const from = root(a), to = root(b);
      if (from === to) continue;
      parents[from] = to; candidate[a].push(b); candidate[b].push(a);
    }
    let path = shortestRoute(candidate, 0, goal);
    const gates = withKeys
      ? [Math.floor(path.length / 3), Math.floor(path.length * 2 / 3)].map((at, key) => ({ a: path[at - 1], b: path[at], key }))
      : [];
    // Partition at the mandatory gates. Braiding stays inside each region,
    // so a loop cannot bypass a locked door or put its key beyond that door.
    const regions = new Int16Array(count).fill(-1);
    let region = 0;
    for (let room = 0; room < count; room++) {
      if (regions[room] !== -1) continue;
      regions[room] = region;
      const queue = [room];
      for (const a of queue) for (const b of candidate[a]) {
        if (regions[b] !== -1 || gates.some(g => g.a === a && g.b === b || g.a === b && g.b === a)) continue;
        regions[b] = region; queue.push(b);
      }
      region++;
    }
    let loops = 0;
    if (path.length >= 55) for (const [a, b] of shuffle(edges)) {
      if (loops === 28) break;
      if (candidate[a].includes(b) || regions[a] !== regions[b] || candidate[a].length !== 1 && candidate[b].length !== 1) continue;
      // Braid dead ends back into the maze, creating circuits instead of
      // easily dismissed short spurs. Reject tiny loops and open rooms.
      if (shortestRoute(candidate, a, b).length < 8) continue;
      candidate[a].push(b); candidate[b].push(a);
      const shorter = shortestRoute(candidate, 0, goal);
      if (shorter.length < 55) { candidate[a].pop(); candidate[b].pop(); continue; }
      path = shorter; loops++;
    }
    const junctions = candidate.filter(next => next.length >= 3).length;
    const choices = path.slice(1, -1).filter(room => candidate[room].length >= 3).length;
    const towardExit = (room: number) => size - 1 - room % size + size - 1 - Math.floor(room / size);
    const misleadingChoices = path.slice(1, -1).filter((room, i) => candidate[room].some(next =>
      next !== path[i] && next !== path[i + 2] && towardExit(next) <= towardExit(path[i + 2]),
    )).length;
    const pathRooms = new Set(path);
    const credibleChoices = path.slice(1, -1).filter((room, i) => candidate[room].some(branch => {
      if (branch === path[i] || branch === path[i + 2]) return false;
      const seen = new Set([room, branch]), queue = [{ room: branch, depth: 1 }];
      for (const step of queue) {
        // A wrong turn must continue for several corridors or reconnect into
        // another route, instead of revealing an immediate dead end.
        if (step.depth >= 4 || pathRooms.has(step.room)) return true;
        for (const next of candidate[step.room]) if (!seen.has(next)) {
          seen.add(next); queue.push({ room: next, depth: step.depth + 1 });
        }
      }
      return false;
    })).length;
    // Rank navigation decisions, deceptive forks and loops, rather than just
    // route length. A long corridor with few choices is a tedious easy maze.
    const score = Math.min(choices, 25) / 25 + Math.min(loops, 24) / 24
      + Math.min(junctions, 75) / 75 + Math.min(misleadingChoices, 12) / 12
      + Math.min(path.length - 1, 54) / 54 + Math.min(credibleChoices, 18) / 18;
    if (score > bestScore) { bestScore = score; links = candidate; route = path; doors = gates; }
    if (score === 6) break;
  }
  const keys = doors.map((door, key) => {
    const start = key === 0 ? 0 : doors[0].b,
      seen = new Set([start]),
      todo = [start],
      distances = new Map([[start, 0]]);
    for (let at = 0; at < todo.length; at++)
      for (const n of links[todo[at]])
        if (
          !seen.has(n) &&
          !doors.some(
            (d) =>
              (d.a === todo[at] && d.b === n) ||
              (d.b === todo[at] && d.a === n),
          )
        ) {
          seen.add(n);
          todo.push(n);
          distances.set(n, distances.get(todo[at])! + 1);
        }
    const choices = todo.filter(
      (n) => n !== 0 && n !== goal && n !== door.a && n !== door.b,
    );
    choices.sort(
      (a, b) =>
        Number(!route.includes(b)) - Number(!route.includes(a)) ||
        distances.get(b)! - distances.get(a)!,
    );
    return choices[0] ?? start;
  });
  const walls: Wall[] = [
    { x1: 0, y1: 0, x2: size, y2: 0 },
    { x1: 0, y1: size, x2: size, y2: size },
    { x1: 0, y1: 0, x2: 0, y2: size },
    { x1: size, y1: 0, x2: size, y2: size },
  ];
  for (let r = 0; r < size; r++)
    for (let c = 0; c < size; c++) {
      const a = r * size + c;
      for (const [b, wall] of [
        [a + 1, { x1: c + 1, y1: r, x2: c + 1, y2: r + 1 }],
        [a + size, { x1: c, y1: r + 1, x2: c + 1, y2: r + 1 }],
      ] as [number, Wall][]) {
        if (
          (b === a + 1 && c === size - 1) ||
          (b === a + size && r === size - 1)
        )
          continue;
        const door = doors.find(
          (d) => (d.a === a && d.b === b) || (d.b === a && d.a === b),
        );
        if (!links[a].includes(b) || door)
          walls.push({ ...wall, ...(door ? { key: door.key } : {}) });
      }
    }
  return { size, links, walls, keys, doors, goal };
}
export const mazeModels = { 15: makeMaze(33), 16: makeMaze(10, true) };
export const center = (room: number, size: number): Point => ({
  x: (room % size) + 0.5,
  y: Math.floor(room / size) + 0.5,
});
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export function wallDistance(p: Point, w: Wall) {
  const dx = w.x2 - w.x1,
    dy = w.y2 - w.y1,
    t = Math.max(
      0,
      Math.min(
        1,
        ((p.x - w.x1) * dx + (p.y - w.y1) * dy) / (dx * dx + dy * dy),
      ),
    );
  return Math.hypot(p.x - w.x1 - t * dx, p.y - w.y1 - t * dy);
}
export const markerRadius = 0.14;
export function canStand(maze: Maze, p: Point, keys: number[]) {
  return (
    p.x >= markerRadius &&
    p.y >= markerRadius &&
    p.x <= maze.size - markerRadius &&
    p.y <= maze.size - markerRadius &&
    maze.walls.every(
      (w) =>
        (w.key !== undefined && keys.includes(w.key)) ||
        wallDistance(p, w) >= markerRadius,
    )
  );
}
