import { CheckAnswer } from "./PuzzleActions";
import { useRef, useState } from "react";

const initial = [
  [0, 1, 3, 4, 5, 6],
  [1, 2, 3, 5],
  [0, 1, 3, 5, 6],
];
const target = [
  [0, 1, 3, 5, 6],
  [1, 2, 3, 5],
  [0, 1, 2, 3, 5, 6],
];
const present = initial.flatMap((segments, digit) =>
  segments.map((segment) => digit * 7 + segment),
);

export function MatchstickGame({
  onResult,
}: {
  onResult: (ok: boolean, text?: string) => void;
}) {
  const [move, setMove] = useState<{ from: number; to: number } | null>(null);
  const [drag, setDrag] = useState<{
    from: number;
    x: number;
    y: number;
    startX: number;
    startY: number;
    to: number | null;
  } | null>(null);
  const [keyboardSource, setKeyboardSource] = useState<number | null>(null);
  const [note, setNote] = useState(
    "Drag one stick to an empty space with a dashed edge. Fix 6 + 4 = 5!",
  );
  const board = useRef<HTMLDivElement>(null);
  const occupied = move
    ? present.filter((n) => n !== move.from).concat(move.to)
    : present;
  const destination = (x: number, y: number) => {
    let nearest: number | null = null,
      distance = 30;
    board.current
      ?.querySelectorAll<HTMLElement>("[data-match-slot]")
      .forEach((slot) => {
        const n = Number(slot.dataset.matchSlot);
        if (occupied.includes(n)) return;
        const box = slot.getBoundingClientRect();
        const d = Math.hypot(
          x - box.x - box.width / 2,
          y - box.y - box.height / 2,
        );
        if (d < distance) {
          distance = d;
          nearest = n;
        }
      });
    return nearest;
  };
  const place = (from: number, to: number) => {
    setMove({ from, to });
    setKeyboardSource(null);
    setNote(
      "You moved one stick. Check your numbers! Or put it back and try a new move.",
    );
  };
  return (
    <>
      <div
        className="matches"
        ref={board}
        aria-label="Numbers made from sticks"
      >
        {initial.map((_, i) => (
          <div className="digit" key={i}>
            {Array.from({ length: 7 }, (_, k) => {
              const n = i * 7 + k,
                on = occupied.includes(n);
              return (
                <button
                  key={k}
                  type="button"
                  data-match-slot={n}
                  aria-label={`Number ${i + 1}, stick ${k + 1}, ${on ? "here" : "empty"}`}
                  className={`seg s${k} ${on ? "on" : ""} ${drag?.from === n ? "lifting" : ""} ${drag?.to === n ? "drop-target" : ""} ${keyboardSource === n ? "picked" : ""}`}
                  aria-describedby="match-instructions"
                  onPointerDown={(e) => {
                    if (!on || move || e.button !== 0) return;
                    e.preventDefault();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setDrag({
                      from: n,
                      x: e.clientX,
                      y: e.clientY,
                      startX: e.clientX,
                      startY: e.clientY,
                      to: null,
                    });
                  }}
                  onPointerMove={(e) => {
                    if (!drag) return;
                    setDrag({
                      ...drag,
                      x: e.clientX,
                      y: e.clientY,
                      to: destination(e.clientX, e.clientY),
                    });
                  }}
                  onPointerUp={(e) => {
                    if (!drag) return;
                    const to = destination(e.clientX, e.clientY);
                    if (
                      to !== null &&
                      Math.hypot(
                        e.clientX - drag.startX,
                        e.clientY - drag.startY,
                      ) >= 6
                    )
                      place(drag.from, to);
                    else
                      setNote(
                        "Drop the stick into an empty dashed space. Your stick went back, so you can try again.",
                      );
                    setDrag(null);
                    if (e.currentTarget.hasPointerCapture(e.pointerId))
                      e.currentTarget.releasePointerCapture(e.pointerId);
                  }}
                  onPointerCancel={() => setDrag(null)}
                  onKeyDown={(e) => {
                    if (e.key !== " " && e.key !== "Enter") return;
                    e.preventDefault();
                    if (move) return;
                    if (on) {
                      setKeyboardSource(n);
                      setNote(
                        "You picked up a stick. Press Tab to find an empty space. Press Enter to put it there.",
                      );
                    } else if (keyboardSource !== null)
                      place(keyboardSource, n);
                  }}
                />
              );
            })}
            {i < 2 && <span className="sign">{i === 0 ? "+" : "="}</span>}
          </div>
        ))}
      </div>
      {drag && (
        <div
          className={`dragged-match ${[1, 2, 4, 5].includes(drag.from % 7) ? "vertical" : ""}`}
          style={{ left: drag.x, top: drag.y }}
          aria-hidden="true"
        />
      )}
      <p className="game-note" role="status">
        {note}
      </p>
      <p id="match-instructions" className="sr-only">
        Drag a stick into an empty dashed space. With a keyboard, press Space to
        pick up a stick. Press Tab to find an empty space, then Enter to put it
        there.
      </p>
      <div className="controls">
        <CheckAnswer
          disabled={!move}
          onClick={() => {
            const correct = target.every(
              (segments, i) =>
                segments.join() ===
                occupied
                  .filter((n) => Math.floor(n / 7) === i)
                  .map((n) => n % 7)
                  .sort()
                  .join(),
            );
            onResult(
              correct,
              correct
                ? "You moved one stick. Now 5 + 4 = 9!"
                : "Those numbers don’t work yet. Put the stick back and try another empty space.",
            );
          }}
        >
          Check my move
        </CheckAnswer>
        <button
          className="secondary"
          disabled={!move && keyboardSource === null}
          onClick={() => {
            setMove(null);
            setKeyboardSource(null);
            setNote("Back to 6 + 4 = 5. Move one stick and try again.");
            onResult(false, "Try a new move.");
          }}
        >
          Put it back
        </button>
      </div>
    </>
  );
}
