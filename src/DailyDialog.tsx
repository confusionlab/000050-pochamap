import { PuzzleActions } from "./PuzzleActions";
import { useEffect, useRef, useState } from "react";
import type { Puzzle } from "./data";
import { Character } from "./Characters";
import { Game } from "./Games";
import { PuzzlePrompt } from "./PuzzlePrompt";
import { dayIndex, formatDay } from "./DailyPuzzles";

export function DailyDialog({ puzzle, onClose, onComplete, preview = false }: { puzzle: Puzzle; onClose: () => void; onComplete: (date: string) => void; preview?: boolean }) {
  const [reset, setReset] = useState(0), [hint, setHint] = useState(false), [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const close = useRef<HTMLButtonElement>(null), pointerFeedback = useRef<typeof result>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement, previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    close.current?.focus();
    return () => { document.body.style.overflow = previousOverflow; opener?.focus(); };
  }, []);
  const clear = (target: EventTarget | null) => {
    if (!(target instanceof Element)) return;
    const control = target.closest("button,input,[role='button'],svg[tabindex]");
    if (!control || control.matches(":disabled,[aria-disabled='true']")) return;
    if (result?.ok && [15, 16].includes(puzzle.id)) return;
    setResult(null);
  };
  const date = puzzle.round!.dateKey;
  return <div className="overlay daily-overlay" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="modal daily-modal" role="dialog" aria-modal="true" aria-labelledby="puzzle-title" onKeyDown={event => {
      if (event.key === "Escape") onClose();
      if (event.key === "Tab") {
        const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),summary,a,[tabindex="0"]'));
        if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls.at(-1)?.focus(); }
        else if (!event.shiftKey && document.activeElement === controls.at(-1)) { event.preventDefault(); controls[0]?.focus(); }
      }
    }}>
      <div className="modal-top"><span className="eyebrow">{preview && "PREVIEW · "}DAY {dayIndex(date) + 1} · {formatDay(date, preview)}</span><button ref={close} className="close secondary" aria-label="Close puzzle" onClick={onClose}>✕</button></div>
      <h2 id="puzzle-title" className="character-title"><Character index={0} />{puzzle.name}</h2>
      <PuzzlePrompt p={puzzle} />
      <PuzzleActions controls={<>
        <button className="secondary" onClick={() => setHint(!hint)}>{hint ? "Hide hint" : "Hint"}</button>
        <button className="secondary" onClick={() => { setReset(reset + 1); setHint(false); setResult(null); }}>Reset</button>
      </>}>
        <div className="game" onPointerDownCapture={() => { pointerFeedback.current = result; }} onClickCapture={event => {
        if (event.detail === 0 || pointerFeedback.current && pointerFeedback.current === result) clear(event.target);
      }} onInputCapture={() => setResult(null)} onKeyDownCapture={event => {
        if (["Enter", " ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Backspace", "Delete"].includes(event.key)) clear(event.target);
      }}>
        <Game key={`${date}-${reset}`} p={puzzle} onResult={(ok, text) => {
          setResult({ ok, text: text || puzzle.explanation });
          if (ok && !preview) onComplete(date);
        }} />
      </div>
      {result && <div role="status" className={`feedback ${result.ok ? "success" : ""}`}>
        {result.ok && !preview ? <img className="daily-reward" src="/world/star-reward.webp" alt="A smiling gold star" /> : <Character index={0} className="feedback-character" />}
        <strong>{result.ok ? preview ? "You figured it out!" : "A little star for you!" : "Let’s try again!"}</strong><p>{result.text}</p>
        {result.ok && <button className="return-to-map" onClick={onClose}>{preview ? "Back to schedule" : "Back to my map ↗"}</button>}
      </div>}
      {hint && <div className="hint"><strong>Hint</strong><p>{puzzle.hint}</p></div>}
      </PuzzleActions>
    </section>
  </div>;
}
