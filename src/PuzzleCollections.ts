import { puzzles, type Puzzle } from "./data";

export type PuzzleCollection = {
  id: string;
  name: string;
  character: number;
  puzzles: Puzzle[];
};

function collection(id: string, name: string, character: number, ids: number[]): PuzzleCollection {
  return { id, name, character, puzzles: ids.map(id => puzzles.find(p => p.id === id)!) };
}

// These families can support new, solver-checked rounds by changing their data.
// This catalog does not claim the current demos already generate new rounds.
export const puzzleCollections = [
  collection("numbers", "Number fun", 0, [6, 7, 8, 9, 10, 26, 28]),
  collection("clues", "Clue hunt", 5, [2]),
  collection("grids", "Number squares", 2, [11, 12]),
  collection("paths", "Find a path", 1, [15, 16, 23, 27]),
  collection("pictures", "Picture play", 3, [4, 22, 24]),
];

// Fixed tilings, fixed stories, and a solved turn strategy need more design work
// to become meaningfully different puzzles, rather than cosmetic variations.
export const savedCollection = collection("saved", "Saved for later", 4, [19, 20, 25, 29, 30]);
export const allCollections = [...puzzleCollections, savedCollection];
