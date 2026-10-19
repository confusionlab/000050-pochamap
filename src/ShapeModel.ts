export type XY = { x: number; y: number };
export type Shape = {
  name: string;
  color: string;
  polygon: XY[];
  home: XY;
  turn: number;
  label: string;
};
export type ShapePuzzle = {
  width: number;
  height: number;
  target: { x: number; y: number; width: number; height: number };
  shapes: Shape[];
};
export type ShapePosition = {
  x: number;
  y: number;
  turn: number;
  fitted: boolean;
};
const colors = [
  "#1738c5",
  "#f5ae25",
  "#33987c",
  "#a259b4",
  "#d26741",
  "#489dc4",
  "#d85b82",
];
function shape(
  points: number[][],
  i: number,
  turn: number,
  label: string,
): Shape {
  const home = {
    x: points.reduce((n, p) => n + p[0], 0) / points.length,
    y: points.reduce((n, p) => n + p[1], 0) / points.length,
  };
  return {
    name: String.fromCharCode(65 + i),
    color: colors[i],
    home,
    turn,
    label,
    polygon: points.map(([x, y]) => ({ x: x - home.x, y: y - home.y })),
  };
}
const triangles = [
  [
    [0, 0],
    [2, 0],
    [0, 2],
  ],
  [
    [2, 0],
    [2, 2],
    [0, 2],
  ],
  [
    [2, 0],
    [3, 0],
    [2, 1],
  ],
  [
    [3, 0],
    [3, 1],
    [2, 1],
  ],
  [
    [2, 1],
    [3, 1],
    [2, 2],
  ],
  [
    [3, 1],
    [3, 2],
    [2, 2],
  ],
];
const tangram = [
  [
    [0, 0],
    [4, 0],
    [2, 2],
  ],
  [
    [0, 0],
    [2, 2],
    [0, 4],
  ],
  [
    [4, 4],
    [4, 2],
    [2, 4],
  ],
  [
    [2, 2],
    [3, 1],
    [3, 3],
  ],
  [
    [0, 4],
    [2, 4],
    [1, 3],
  ],
  [
    [2, 2],
    [3, 3],
    [2, 4],
    [1, 3],
  ],
  [
    [4, 0],
    [4, 2],
    [3, 3],
    [3, 1],
  ],
];
export const shapePuzzles: Record<number, ShapePuzzle> = {
  19: {
    width: 6.4,
    height: 0,
    target: { x: 1.7, y: 0.5, width: 3, height: 2 },
    shapes: triangles.map((p, i) =>
      shape(p, i, [1, 3, 2, 5, 6, 1][i], "triangle"),
    ),
  },
  20: {
    width: 6.4,
    height: 0,
    target: { x: 1.2, y: 0.5, width: 4, height: 4 },
    shapes: tangram.map((p, i) =>
      shape(
        p,
        i,
        [1, 3, 2, 5, 6, 1, 1][i],
        i === 5 ? "square" : i === 6 ? "slanted shape" : "triangle",
      ),
    ),
  },
};
export function transformed(shape: Shape, position: ShapePosition): XY[] {
  const a = (position.turn * Math.PI) / 4,
    c = Math.cos(a),
    s = Math.sin(a);
  return shape.polygon.map((p) => ({
    x: position.x + p.x * c - p.y * s,
    y: position.y + p.x * s + p.y * c,
  }));
}
export function bounds(points: XY[]) {
  return {
    left: Math.min(...points.map((p) => p.x)),
    right: Math.max(...points.map((p) => p.x)),
    top: Math.min(...points.map((p) => p.y)),
    bottom: Math.max(...points.map((p) => p.y)),
  };
}
export function signedArea(points: XY[]) {
  return (
    points.reduce((area, p, i) => {
      const q = points[(i + 1) % points.length];
      return area + p.x * q.y - q.x * p.y;
    }, 0) / 2
  );
}
export const area = (points: XY[]) => Math.abs(signedArea(points));
export function intersection(a: XY[], b: XY[]): XY[] {
  let out = a;
  const direction = Math.sign(signedArea(b));
  for (let i = 0; i < b.length; i++) {
    const p = b[i],
      q = b[(i + 1) % b.length],
      cross = (v: XY) =>
        direction * ((q.x - p.x) * (v.y - p.y) - (q.y - p.y) * (v.x - p.x));
    const input = out;
    out = [];
    for (let j = 0; j < input.length; j++) {
      const from = input[j],
        to = input[(j + 1) % input.length],
        f = cross(from),
        t = cross(to);
      if (f >= -1e-9) out.push(from);
      if (f >= -1e-9 !== t >= -1e-9) {
        const ratio = f / (f - t);
        out.push({
          x: from.x + (to.x - from.x) * ratio,
          y: from.y + (to.y - from.y) * ratio,
        });
      }
    }
  }
  return out;
}
export function fits(
  puzzle: ShapePuzzle,
  positions: ShapePosition[],
  index: number,
  position: ShapePosition,
) {
  const poly = transformed(puzzle.shapes[index], position),
    t = puzzle.target;
  return (
    poly.every(
      (p) =>
        p.x >= t.x - 1e-6 &&
        p.y >= t.y - 1e-6 &&
        p.x <= t.x + t.width + 1e-6 &&
        p.y <= t.y + t.height + 1e-6,
    ) &&
    positions.every(
      (other, i) =>
        i === index ||
        !other.fitted ||
        area(intersection(poly, transformed(puzzle.shapes[i], other))) < 1e-5,
    )
  );
}
export function snap(
  puzzle: ShapePuzzle,
  positions: ShapePosition[],
  index: number,
  position: ShapePosition,
): ShapePosition | null {
  const t = puzzle.target,
    candidates = [position],
    poly = transformed(puzzle.shapes[index], position);
  for (const p of poly) {
    const x = t.x + Math.round((p.x - t.x) * 2) / 2,
      y = t.y + Math.round((p.y - t.y) * 2) / 2;
    if (Math.hypot(x - p.x, y - p.y) < 0.2)
      candidates.push({
        ...position,
        x: position.x + x - p.x,
        y: position.y + y - p.y,
      });
  }
  // Prefer aligned edges over leaving a tiny gap near the outline.
  const aligned = candidates
    .slice(1)
    .sort(
      (a, b) =>
        Math.hypot(a.x - position.x, a.y - position.y) -
        Math.hypot(b.x - position.x, b.y - position.y),
    );
  return (
    [...aligned, position].find((p) => fits(puzzle, positions, index, p)) ??
    null
  );
}
export function startingPositions(puzzle: ShapePuzzle): ShapePosition[] {
  let x = 0.2,
    y = puzzle.target.y + puzzle.target.height + 0.6,
    rowHeight = 0;
  const positions = puzzle.shapes.map((s) => {
    const turn = s.turn,
      b = bounds(transformed(s, { x: 0, y: 0, turn, fitted: false })),
      w = b.right - b.left,
      h = b.bottom - b.top;
    if (x + w > puzzle.width - 0.2) {
      x = 0.2;
      y += rowHeight + 0.24;
      rowHeight = 0;
    }
    const p = { x: x - b.left, y: y - b.top, turn, fitted: false };
    x += w + 0.24;
    rowHeight = Math.max(rowHeight, h);
    return p;
  });
  puzzle.height = y + rowHeight + 0.25;
  return positions;
}
export const shapeStarts = Object.fromEntries(
  Object.entries(shapePuzzles).map(([id, puzzle]) => [
    id,
    startingPositions(puzzle),
  ]),
);
export const solutionPositions = (puzzle: ShapePuzzle): ShapePosition[] =>
  puzzle.shapes.map((s) => ({
    x: s.home.x + puzzle.target.x,
    y: s.home.y + puzzle.target.y,
    turn: 0,
    fitted: true,
  }));
