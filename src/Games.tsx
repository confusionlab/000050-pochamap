import { CheckAnswer } from "./PuzzleActions";
import { lazy, Suspense, useState } from "react";
import { Character, PictureText, SvgCharacter } from "./Characters";
const BlockCountingGame = lazy(() => import("./BlockCountingGame"));
import type { Puzzle } from "./data";
import { visualQuestions } from "./PuzzlePrompt";
import { HeaviestGame, OddCoinGame } from "./WeightGames";
import { MatchstickGame } from "./MatchstickGame";
import {
  TileAnswer,
  DigitSlot,
} from "./DragTiles";
import { PathGame } from "./PathGames";
import { FriendClueGame } from "./FriendClueGame";
import { RiverGame } from "./RiverGame";
import { LastPickGame } from "./LastPickGame";
import { TargetGame, MissingSignsGame } from "./ArithmeticGames";
import {
  MazeGame,
  SlidingGame,
  MirrorGame,
  LightsGame,
  PiecesGame,
} from "./VisualGames";
export function Game({
  p,
  onResult,
}: {
  p: Puzzle;
  onResult: (ok: boolean, text?: string) => void;
}) {
  const [aux, X] = useState(0),
    [grid, G] = useState<number[]>([]);
  const report = (ok: boolean) =>
    onResult(
      ok,
      ok
        ? p.explanation
        : "Give it another try. You can tap Help, please! for a clue.",
    );
  if (p.id === 2) return <HeaviestGame onResult={onResult} />;
  if (p.id === 3) return <OddCoinGame onResult={onResult} />;
  if (p.id === 4) return <MatchstickGame onResult={onResult} />;
  if (p.id === 7) return <TargetGame p={p} onResult={onResult} />;
  if (p.id === 8) return <MissingSignsGame onResult={onResult} />;
  if (p.id === 13) return <FriendClueGame p={p} onResult={onResult} />;
  if (p.id === 22) return <Suspense fallback={<p>Opening the blocks…</p>}><BlockCountingGame heights={p.round?.blockHeights} onResult={onResult} /></Suspense>;
  if (p.id === 11 || p.id === 12) {
    const size = p.id === 11 ? 4 : 3,
      initial =
        p.round?.gridInitial ?? (p.id === 11
          ? [1, 0, 0, 4, 0, 4, 1, 0, 2, 0, 4, 0, 0, 3, 0, 1]
          : [0, 0, 3, 0, 0, 0, 0, 0, 0]);
    const vals = grid.length ? grid : initial;
    const check = () => {
      let ok = vals.every((n) => n > 0);
      for (let r = 0; r < size; r++) {
        ok &&= new Set(vals.slice(r * size, r * size + size)).size === size;
        ok &&=
          new Set(Array.from({ length: size }, (_, c) => vals[c * size + r]))
            .size === size;
      }
      if (size === 4) {
        for (let r = 0; r < 4; r += 2)
          for (let c = 0; c < 4; c += 2)
            ok &&=
              new Set([
                vals[r * 4 + c],
                vals[r * 4 + c + 1],
                vals[(r + 1) * 4 + c],
                vals[(r + 1) * 4 + c + 1],
              ]).size === 4;
      } else
        ok &&=
          vals[0] + vals[1] === 3 &&
          vals[3] + vals[6] === 5 &&
          vals[4] + vals[5] === 4 &&
          vals[7] + vals[8] === 3;
      report(ok);
    };
    const cages = ["3+", "3+", "3", "5+", "4+", "4+", "5+", "3+", "3+"];
    return (
      <>
        <div
          className={`board number-board ${size === 3 ? "cage-board" : "sudoku-board"}`}
          data-digit-group
          style={{ gridTemplateColumns: `repeat(${size},1fr)` }}
        >
          {vals.map((n, i) => (
            <DigitSlot
              key={i}
              value={n ? String(n) : ""}
              allowed={Array.from({ length: size }, (_, k) =>
                String(k + 1),
              ).join("")}
              onChange={(digit) =>
                G(vals.map((value, k) => (k === i ? Number(digit) : value)))
              }
              disabled={!!initial[i]}
              label={`Line across ${Math.floor(i / size) + 1}, space ${(i % size) + 1}, ${n || "empty"}${initial[i] ? ", already filled in" : ""}`}
              className={
                size === 4
                  ? "sudoku"
                  : `cage cage${[0, 0, 1, 2, 3, 3, 2, 4, 4][i]} ${[[-3,"top"],[3,"bottom"],[-1,"left"],[1,"right"]].filter(([delta]) => {
                    const d = Number(delta), other = i + d, ids = [0,0,1,2,3,3,2,4,4];
                    return other < 0 || other > 8 || Math.abs(d) === 1 && Math.floor(other/3) !== Math.floor(i/3) || ids[other] !== ids[i];
                  }).map(([,side]) => `cage-${side}`).join(" ")}`
              }
            >
              {size === 3 && [0, 3, 4, 7].includes(i) && <small>{cages[i]}</small>}
            </DigitSlot>
          ))}
        </div>
        <CheckAnswer onClick={check}>Check my squares</CheckAnswer>
      </>
    );
  }
  if ([15, 16, 17].includes(p.id))
    return <MazeGame p={p} onResult={onResult} />;
  if (p.id === 18) return <SlidingGame p={p} onResult={onResult} />;
  if (p.id === 19 || p.id === 20)
    return <PiecesGame p={p} onResult={onResult} />;
  if (p.id === 21) return <MirrorGame p={p} onResult={onResult} />;
  if (p.id === 24) return <LightsGame p={p} onResult={onResult} />;
  if (p.id === 23 || p.id === 27) return <PathGame p={p} onResult={onResult} />;
  if (p.id === 25) return <RiverGame onResult={onResult} />;
  if (p.id === 26) {
    const amounts = grid.length ? grid : [0, 0];
    const update = (g: number[]) => {
      G(g);
      X(0);
      if (g[0] === 4) report(true);
      else if (amounts[0] === 4)
        onResult(false, "Get 4L in the tall cup again!");
    };
    return (
      <>
        <div className="jugs">
          {[5, 3].map((cap, i) => (
            <div key={cap}>
              <div className="jug-holder">
              <Character index={i === 0 ? 1 : 2} className="jug-character" />
              <button
                type="button"
                className={`jug ${aux === i + 1 ? "jug-selected" : ""}`}
                style={{ height: `${cap * 36 + 3}px` }}
                aria-label={`${cap}-liter cup containing ${amounts[i]} liters of water`}
                aria-pressed={aux === i + 1}
                data-capacity={cap}
                data-amount={amounts[i]}
                onClick={() => {
                  if (aux === i + 1) { X(0); return; }
                  if (!aux) { if (amounts[i] > 0) X(i + 1); return; }
                  const source = aux - 1;
                  const moved = Math.min(amounts[source], cap - amounts[i]);
                  const next = [...amounts];
                  next[source] -= moved;
                  next[i] += moved;
                  update(next);
                }}
              >
                <div className="jug-water" style={{ height: `${amounts[i] * 36}px` }} />
                {Array.from({length: cap}, (_, step) => (
                  <span className="jug-mark" key={step} style={{bottom: `${(step + 1) * 36}px`}} aria-hidden="true">{step + 1}</span>
                ))}
                <strong>
                  {amounts[i]} / {cap} L
                </strong>
              </button>
              </div>
              <button
                disabled={amounts[i] === cap}
                onClick={() =>
                  update(amounts.map((n, j) => (j === i ? cap : n)))
                }
              >
                Fill
              </button>
              <button
                className="secondary"
                disabled={amounts[i] === 0}
                onClick={() => update(amounts.map((n, j) => (j === i ? 0 : n)))}
              >
                Empty
              </button>
            </div>
          ))}
        </div>
        <p className="game-note jug-instruction" role="status">
          {aux ? "Now tap the other cup to pour. Tap this cup again to cancel." : "Tap a cup with water, then the other cup to pour."}
        </p>
      </>
    );
  }
  if (p.id === 29) return <LastPickGame onResult={onResult} />;
  if (p.id === 30)
    return (
      <>
        <div className="clues visual-lock-clues">
          <div aria-label="First number: what comes after 2, 4, 6?">
            <small>①</small>
            <p>
              2, 4, 6, <b>?</b>
            </p>
          </div>
          <div aria-label="Second number: two Pengsas add up to 12. What is one Pengsa?">
            <small>②</small>
            <p><PictureText text="● + ● = 12" /></p>
            <p>
              <Character index={1} className="picture-character" /> = <b>?</b>
            </p>
          </div>
          <div aria-label="Third number: how many sides does a triangle have?">
            <small>③</small>
            <p>
              <svg className="lock-triangle" viewBox="0 0 90 75" aria-hidden="true"><path d="M45 5L85 69H5Z" fill="#d9f2df" stroke="#1738c5" strokeWidth="3"/><SvgCharacter index={2} x={45} y={45} size={24}/></svg> → <b>?</b>
              <span className="clue-word">sides</span>
            </p>
          </div>
        </div>
        <TileAnswer
          count={3}
          label="The 3 numbers for the door"
          action="Open the door"
          onAnswer={(answer) => report(answer === "863")}
        />
      </>
    );
  return (
    <>
      <div
        className="visual"
        role={p.id === 13 ? "img" : undefined}
        aria-label={
          p.id === 13
            ? "Mia, Leo and Sam each have one friend. Mia has Pochaco. Leo does not have SingYangy. Who has Mini Koro?"
            : undefined
        }
      >
        {p.visual.map((line, i) => <div key={i}><PictureText text={line} /></div>)}
        {visualQuestions[p.id] && (
          <div
            className="visual-question"
            role="img"
            aria-label={visualQuestions[p.id].label}
          >
            <PictureText text={visualQuestions[p.id].picture} />
          </div>
        )}
      </div>
      {p.choices ? (
        <div className="controls">
          {p.choices.map((c) => (
            <button
              key={c}
              onClick={() => {
                report(c === p.answer);
              }}
            >
              {c}
            </button>
          ))}
        </div>
      ) : (
        <TileAnswer
          count={p.answer.length}
          kind={p.id === 14 ? "letter" : "digit"}
          palette={
            p.id === 14
              ? Array.from({ length: 26 }, (_, i) =>
                  String.fromCharCode(65 + i),
                )
              : undefined
          }
          onAnswer={(answer) =>
            report(answer.toLowerCase() === p.answer.toLowerCase())
          }
        />
      )}
    </>
  );
}
