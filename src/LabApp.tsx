import { PuzzleActions } from "./PuzzleActions";
import { useEffect, useRef, useState } from "react";
import type { Puzzle } from "./data";
import { puzzleCollections, savedCollection, allCollections } from "./PuzzleCollections";
import { Game } from "./Games";
import { Character, characters } from "./Characters";
import "./style.css";
import { PuzzlePrompt } from "./PuzzlePrompt";
import { targetPuzzle } from "./TargetModel";
function newTargetRound(base: Puzzle) {
  const seed = crypto.getRandomValues(new Uint32Array(1))[0], targets = [12, 18, 20, 24, 30, 36];
  return targetPuzzle(base, seed, targets[seed % targets.length]);
}
function PuzzleGallery({ items, onOpen }: { items: Puzzle[]; onOpen: (puzzle: Puzzle) => void }) {
  return <div className="gallery">
    {items.map((p, index) => <button
      className={`card ${p.category.toLowerCase()}`}
      key={p.id}
      onClick={() => onOpen(p)}
    >
      <div className="card-top">
        <span className="puzzle-icon"><Character index={p.id - 1} /></span>
        <span className="number">{String(index + 1).padStart(2, "0")}</span>
      </div>
      <div className="category">{p.category === "Logic" ? "Clues" : p.category}</div>
      <h3>{p.name}</h3>
      <p>{p.description}</p>
      <span className="play">Play puzzle <span>＋</span></span>
    </button>)}
  </div>;
}
export default function LabApp() {
  const [current, C] = useState<Puzzle | null>(null),
    [reset, R] = useState(0),
    [hint, H] = useState(false),
    [result, F] = useState<{ ok: boolean; text: string } | null>(null);
  const close = useRef<HTMLButtonElement>(null),
    opener = useRef<HTMLElement | null>(null),
    pointerFeedback = useRef<typeof result>(null);
  useEffect(() => {
    if (current) {
      close.current?.focus();
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
        opener.current?.focus();
      };
    }
  }, [current]);
  const open = (p: Puzzle) => {
    opener.current = document.activeElement as HTMLElement;
    if (p.id === 7) {
      let next = newTargetRound(p);
      for (let attempt = 0; attempt < 16 && next.round!.targetValue === p.round?.targetValue && next.round!.targetNumbers!.slice().sort().join() === p.round?.targetNumbers?.slice().sort().join(); attempt++)
        next = newTargetRound(p);
      C(next);
    } else C(p);
    R(0);
    H(false);
    F(null);
  };
  const clearDuringPlay = (target: EventTarget | null) => {
    if (!(target instanceof Element)) return;
    const control = target.closest("button,input,[role='button'],svg[tabindex]");
    if (!control || control.matches(":disabled,[aria-disabled='true']")) return;
    if (result?.ok && current && [15, 16].includes(current.id)) return;
    F(null);
  };
  const currentCollection = current ? allCollections.find(group => group.puzzles.some(p => p.id === current.id))! : null;
  const activeCount = puzzleCollections.reduce((total, group) => total + group.puzzles.length, 0);
  return (
    <>
      <header>
        <a className="brand" href="/">
          pocha<span>map</span>
          <img className="brand-character brand-icon" src="/icons/icon-192.png" width="44" height="44" alt="" />
        </a>
        <span className="header-note">THE PUZZLE PLAYGROUND</span>
        <span className="badge">Pick and play</span>
      </header>
      <main>
        <div className="intro">
          <div>
            <span className="eyebrow">A LITTLE THINKING. A LOT OF PLAY.</span>
            <h1>
              What will you
              <br />
              <em>figure out</em> today?
            </h1>
            <p>Pick a puzzle and give it a try!</p>
          </div>
          <div className="intro-mark" aria-hidden="true">
            {[0, 1, 2, 3].map(i => <span key={i}><Character index={i} /></span>)}
          </div>
        </div>
        <div className="collection-head">
          <h2>Pick from {activeCount} puzzles</h2>
          <span>{puzzleCollections.length} groups to explore</span>
        </div>
        <nav className="group-links" aria-label="Puzzle groups">
          {puzzleCollections.map(group => <a key={group.id} href={`#group-${group.id}`}><Character index={group.character} />{group.name}</a>)}
        </nav>
        {puzzleCollections.map(group => <section className={`puzzle-collection collection-${group.id}`} key={group.id} id={`group-${group.id}`} aria-labelledby={`title-${group.id}`}>
          <div className="group-heading"><h2 id={`title-${group.id}`}><Character index={group.character} />{group.name}</h2><span>{group.puzzles.length} puzzles</span></div>
          <PuzzleGallery items={group.puzzles} onOpen={open} />
        </section>)}
        <details className="saved-puzzles">
          <summary><Character index={savedCollection.character} /><span>{savedCollection.name}</span><span>{savedCollection.puzzles.length} puzzles</span></summary>
          <PuzzleGallery items={savedCollection.puzzles} onOpen={open} />
        </details>
        <footer><div className="character-parade">{characters.map((c, i) => <Character key={c.id} index={i} decorative={false} />)}</div>Take your time. Have fun! There’s no timer.</footer>
      </main>
      {current && (
        <div
          className="overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) C(null);
          }}
        >
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="puzzle-title"
            onKeyDown={(e) => {
              if (e.key === "Escape") C(null);
              if (e.key === "Tab") {
                const list = Array.from(
                  e.currentTarget.querySelectorAll<HTMLElement>(
                    'button:not(:disabled),input:not(:disabled),summary,a,[tabindex="0"]',
                  ),
                );
                const first = list[0],
                  last = list[list.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                  e.preventDefault();
                  last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                  e.preventDefault();
                  first.focus();
                }
              }
            }}
          >
            <div className="modal-top">
              <span className="eyebrow">
                {currentCollection!.name} ·
                Puzzle {currentCollection!.puzzles.findIndex((p) => p.id === current.id) + 1}/
                {currentCollection!.puzzles.length}
              </span>
              <button
                ref={close}
                className="close secondary"
                aria-label="Close puzzle"
                onClick={() => C(null)}
              >
                ✕
              </button>
            </div>
            <h2 id="puzzle-title" className="character-title"><Character index={current.id - 1} />{current.name}</h2>
            <PuzzlePrompt p={current} />
            <PuzzleActions controls={<>
              {current.id === 7 && <button className="secondary" onClick={() => open(current)}>New puzzle</button>}
              <button className="secondary" onClick={() => H(!hint)}>
                {hint ? "Hide help" : "Help, please!"}
              </button>
              <button
                className="secondary"
                onClick={() => {
                  R(reset + 1);
                  H(false);
                  F(null);
                }}
              >
                Start over
              </button>
              <button
                className="secondary"
                onClick={() =>
                  open(
                    currentCollection!.puzzles[
                      (currentCollection!.puzzles.findIndex((p) => p.id === current.id) + 1) %
                        currentCollection!.puzzles.length
                    ],
                  )
                }
              >
                Next puzzle
              </button>
            </>}>
              <div className="game"
              onPointerDownCapture={(event) => {
                pointerFeedback.current = result;
              }}
              onClickCapture={(event) => {
                if (event.detail === 0 || pointerFeedback.current && pointerFeedback.current === result) clearDuringPlay(event.target);
              }}
              onInputCapture={() => F(null)}
              onKeyDownCapture={(event) => {
                if (["Enter", " ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Backspace", "Delete"].includes(event.key)) clearDuringPlay(event.target);
              }}
            >
              <Game
                key={`${current.id}-${current.round?.seed ?? "demo"}-${reset}`}
                p={current}
                onResult={(ok, text) =>
                  F({ ok, text: text || current.explanation })
                }
              />
            </div>
            {result && (
              <div
                role="status"
                className={`feedback ${result.ok ? "success" : ""}`}
              >
                <Character index={result.ok ? 0 : current.id - 1} className="feedback-character" />
                <strong>
                  {result.ok ? "You figured it out!" : "Try again!"}
                </strong>
                <p>{result.text}</p>
              </div>
            )}
            {hint && (
              <div className="hint">
                <strong>Try this</strong>
                <p>{current.hint}</p>
              </div>
            )}
            </PuzzleActions>
          </section>
        </div>
      )}
    </>
  );
}
