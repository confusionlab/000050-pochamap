import type { Puzzle } from "./data";
import type { ReactNode } from "react";
import { Character, PictureText } from "./Characters";

// Show the goal with pictures. Longer rules stay available on demand.
const goals: Record<
  number,
  { picture: ReactNode; label: string; rule?: string }
> = {
  2: {
    picture: (
      <>
        <Character index={0} /> <span>↓ = ?</span>
      </>
    ),
    label: "Choose the heaviest friend",
  },
  3: {
    picture: "◉ ↓ = ?",
    label: "Find the one heavier coin",
    rule: "1 heavy coin · 8 coins · Try as often as you like",
  },
  4: {
    picture: "╱ ↪ 1   ✓",
    label: "Move just one matchstick to make the numbers correct",
    rule: "Move 1 stick.",
  },
  8: {
    picture: "(8 □ 3) □ 3 = 15",
    label: "Choose the two signs to get 15",
    rule: "Do the part in ( ) first.",
  },
  11: {
    picture: "1  2  3  4   ↔ ↕",
    label:
      "Fill each line across, each line down, and each corner group with 1 through 4 once",
    rule: "Each line and each corner group: use each number once.",
  },
  12: {
    picture: "1  2  3   ↔ ↕",
    label:
      "Fill each line with 1, 2, 3 once and make each color group add up to its clue",
    rule: "Each line: use each number once. Match the little + clues too.",
  },
  15: {
    picture: <><Character index={0} className="picture-character" /><span>⤳ ⚑</span></>,
    label: "Drag Pochaco through the maze to the flag",
    rule: "Keep holding to turn corners. Stay inside the paths.",
  },
  16: {
    picture: "⚿A → ▥A   ⚿B → ▥B   → ⚑",
    label: "Find key A for door A and key B for door B, then reach the flag",
  },
  17: {
    picture: "▣ → ↑ → ↓ → ⚑",
    label: "Plan arrows to guide Pochaco to the flag",
    rule: "1 arrow = 1 step. Avoid walls.",
  },
  18: {
    picture: (
      <div className="goal-mini-board">
        {[1, 2, 3, 4, 5, 6, 7, 8, ""].map((n, i) => (
          <span key={i}>{n}</span>
        ))}
      </div>
    ),
    label: "Put 1 through 8 in order with the empty space at the bottom right",
    rule: "Drag a number into the empty space next to it.",
  },
  19: {
    picture: "◢ ◣ ◤ ◥ → ▭",
    label: "Fit all six triangles into the rectangle",
    rule: "6 pieces · No gaps · No covering another piece",
  },
  20: {
    picture: "▰ ▟ ▙ → ▭",
    label: "Fit all seven shapes into the square",
    rule: "7 shapes · No gaps · No covering another shape",
  },
  21: {
    picture: <div className="mirror-character-goal"><div>{[1, 3, 2].map(i => <Character key={i} index={i} />)}</div><span>┊</span><div>{[2, 3, 1].map(i => <Character key={i} index={i} />)}</div></div>,
    label: "Flip the colored picture left to right",
    rule: "Flip left ↔ right. Keep top ↑ and bottom ↓.",
  },
  23: {
    picture: "● ─ ● ─ ●   ✓",
    label: "Follow every line exactly once",
    rule: "Every line once. Don’t go over a line twice.",
  },
  24: {
    picture: "☼ → ◼",
    label: "Turn all lights off",
    rule: "A tap changes that light and the ones above, below, left and right.",
  },
  25: {
    picture: "🦊 🐔 🌱 → 🚣 → 🦊 🐔 🌱",
    label: "Take Chipdora, Pengsa and Upalupa safely across the river",
    rule: "Boat: you + 1. Stay with Chipdora + Pengsa and Pengsa + Upalupa.",
  },
  26: {
    picture: <span>Make a cup with 4L of water!</span>,
    label: "Make a cup with 4L of water!",
  },
  27: {
    picture: "A → ● → ● → ● → E",
    label: "Visit every island once, starting at A and finishing at E",
    rule: "Every island once. Follow the bridges.",
  },
  28: {
    picture: "≠ → ?",
    label: "Choose the number that does not fit the pattern",
    rule: "One doesn’t fit.",
  },
  29: {
    picture: "●●●●●●●● → ● → 🏆",
    label: "Take the last friend to win",
    rule: "Take 1 or 2. You and the computer take turns.",
  },
  30: { picture: "□ □ □ → 🔓", label: "Find three numbers to unlock the door" },
};
export function PuzzlePrompt({ p }: { p: Puzzle }) {
  const goal = (p.round && p.id !== 26) || [19, 20, 21, 22, 25, 29].includes(p.id) ? undefined : goals[p.id];
  return (
    <>
      {goal && (
        <div
          className="puzzle-goal"
          role="img"
          aria-label={`${goal.label}${goal.rule ? `. ${goal.rule}` : ""}`}
        >
          <div className="goal-picture" aria-hidden="true">
            {typeof goal.picture === "string" ? <PictureText text={goal.picture} /> : goal.picture}
          </div>
          {goal.rule && <p aria-hidden="true">{goal.rule}</p>}
        </div>
      )}
      <details className="play-help">
        <summary>How to play</summary>
        <p>{p.task}</p>
      </details>
    </>
  );
}
export const visualQuestions: Record<
  number,
  { picture: string; label: string }
> = {
  1: { picture: "★ = ?", label: "How much does Pochaco weigh?" },
  10: {
    picture: "△ + △ = ?",
    label: "What do two Upalupas add up to?",
  },
  13: { picture: "🐰 → ?", label: "Who has Mini Koro?" },
};
