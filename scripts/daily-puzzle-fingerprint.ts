import type { Puzzle } from '../src/data.ts';
import { makeMaze } from '../src/MazeModel.ts';

// Compare playable content, excluding date, seed, and explanatory copy.
export function puzzleFingerprint(puzzle: Puzzle): string {
  let board: unknown = puzzle.visual;
  if (puzzle.id === 11) board = puzzle.round!.gridInitial;
  if (puzzle.id === 22) board = puzzle.round!.blockHeights;
  if (puzzle.id === 15 || puzzle.id === 16) {
    const maze = makeMaze(puzzle.round!.seed, puzzle.id === 16);
    board = [maze.links.map(neighbors => [...neighbors].sort((a, b) => a - b)), maze.keys, maze.doors, maze.goal];
  }
  return JSON.stringify([puzzle.id, board]);
}
