export const mazeFloors: Record<number, number[]> = {
  17: [
    0, 2, 3, 4, 5, 6, 7, 11, 13, 14, 16, 17, 18, 20, 21, 23, 27, 28, 30, 31, 32,
    34, 35, 39, 41, 42, 43, 44, 45, 46, 48,
  ],
};
export const adjacent = (a: number, b: number, size: number) =>
  Math.abs(Math.floor(a / size) - Math.floor(b / size)) +
    Math.abs((a % size) - (b % size)) ===
  1;
export const slidingStart = [7, 2, 4, 5, 0, 6, 8, 3, 1];
export const mirrorPattern = [
  1, 0, 2, 3, 0, 2, 1, 0, 1, 3, 0, 3, 2, 0, 1, 3, 0, 1, 2, 2, 1, 2, 0, 3, 0,
];
export const mirrorTarget = mirrorPattern.map(
  (_, i) => mirrorPattern[Math.floor(i / 5) * 5 + 4 - (i % 5)],
);
export const palette = ["#f3f5fb", "#1738c5", "#f5ae25", "#33987c"];
export const colorNames = ["Empty", "Pengsa", "Bored", "Upalupa"];
export const toggleLights = (board: number[], i: number) =>
  board.map((n, j) => (i === j || adjacent(i, j, 4) ? 1 - n : n));
export const lightScramble = [0, 2, 5, 7, 8, 10, 13];
export const lightsStart = lightScramble.reduce(
  toggleLights,
  Array<number>(16).fill(0),
);
export type Piece = {
  name: string;
  cells?: number[][];
  span?: number;
  color: string;
};
export const packingPieces: Piece[] = [
  {
    name: "A",
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
    ],
    color: "#1738c5",
  },
  {
    name: "B",
    cells: [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ],
    color: "#f5ae25",
  },
  {
    name: "C",
    cells: [
      [1, 0],
      [2, 0],
      [0, 1],
      [1, 1],
    ],
    color: "#33987c",
  },
  {
    name: "D",
    cells: [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 2],
    ],
    color: "#a259b4",
  },
  {
    name: "E",
    cells: [
      [1, 0],
      [1, 1],
      [0, 2],
      [1, 2],
    ],
    color: "#d26741",
  },
];
export const trianglePieces: Piece[] = [2, 2, 1, 1, 1, 1].map((span, i) => ({
  name: String.fromCharCode(65 + i),
  span,
  color: ["#1738c5", "#f5ae25", "#33987c", "#a259b4", "#d26741", "#489dc4"][i],
}));
export function pieceCells(piece: Piece, turn: number): number[][] {
  let cells = piece.cells!.map((p) => [...p]);
  for (let k = 0; k < turn; k++) cells = cells.map(([x, y]) => [-y, x]);
  const minX = Math.min(...cells.map((p) => p[0])),
    minY = Math.min(...cells.map((p) => p[1]));
  return cells.map(([x, y]) => [x - minX, y - minY]);
}
export function pieceCover(
  piece: Piece,
  turn: number,
  anchor: number,
  width: number,
  height: number,
): number[] | null {
  const x = anchor % width,
    y = Math.floor(anchor / width);
  if (piece.cells) {
    const cells = pieceCells(piece, turn);
    if (cells.some(([dx, dy]) => x + dx >= width || y + dy >= height))
      return null;
    return cells.map(([dx, dy]) => (y + dy) * width + x + dx);
  }
  const span = piece.span!;
  if (x + span > width || y + span > height) return null;
  const cover: number[] = [];
  const wedges = [
    [0.5, 1 / 6],
    [5 / 6, 0.5],
    [0.5, 5 / 6],
    [1 / 6, 0.5],
  ];
  for (let dy = 0; dy < span; dy++)
    for (let dx = 0; dx < span; dx++)
      wedges.forEach(([wx, wy], w) => {
        const px = dx + wx,
          py = dy + wy;
        const inside = [px + py < span, py < px, px + py > span, py > px][turn];
        if (inside) cover.push(((y + dy) * width + x + dx) * 4 + w);
      });
  return cover;
}
export const trianglePoints = [
  "0,0 100,0 0,100",
  "0,0 100,0 100,100",
  "100,0 100,100 0,100",
  "0,0 100,100 0,100",
];
