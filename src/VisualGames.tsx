import { useEffect, useRef, useState } from "react";
import { Character, CharacterTile, SvgCharacter } from "./Characters";
import { ContinuousMaze } from "./ContinuousMaze";
import type { Puzzle } from "./data";
import { DragBoard, DragTile, DropSlot } from "./DragTiles";
import {
  adjacent,
  mazeFloors,
  slidingStart,
  mirrorPattern,
  mirrorTarget,
  colorNames,
  toggleLights,
  lightsStart,
} from "./VisualPuzzleData";
type Props = { p: Puzzle; onResult: (ok: boolean, text?: string) => void };
const cellLabel = (i: number, size: number) =>
  `Line across ${Math.floor(i / size) + 1}, space ${(i % size) + 1}`;
export function MazeGame({ p, onResult }: Props) {
  const [pos, setPos] = useState(0),
    [trail, setTrail] = useState([0]),
    [arrows, setArrows] = useState<number[]>([]),
    [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const robot = p.id === 17,
    floor = mazeFloors[p.id],
    symbols = ["↑", "→", "↓", "←"];
  if (!robot) return <ContinuousMaze p={p} onResult={onResult} />;
  function run() {
    if (running || !arrows.length) return;
    setRunning(true); setPos(0); setTrail([0]);
    let n = 0, step = 0;
    const visited = [0];
    const advance = () => {
      const arrow = arrows[step++];
      const next = n + [-7, 1, 7, -1][arrow];
      if (
        next < 0 ||
        next >= 49 ||
        !adjacent(n, next, 7) ||
        !floor.includes(next)
      ) {
        setPos(n);
        setTrail(visited);
        setRunning(false);
        onResult(
          false,
          "Pochaco bumped into a wall. Change your arrows and try again!",
        );
        return;
      }
      n = next;
      visited.push(n);
      setPos(n); setTrail([...visited]);
      if (step < arrows.length) timer.current = setTimeout(advance, 160);
      else {
        setRunning(false);
        onResult(n === 48, n === 48 ? p.explanation : "Pochaco stopped before the flag. Add or change some arrows.");
      }
    };
    timer.current = setTimeout(advance, 160);
  }
  return (
    <DragBoard
      onDrop={(tile, target) => {
        if (!running && tile.kind === "arrow" && robot && target.startsWith("arrow:")) {
          const at = Number(target.split(":")[1]);
          const next = [...arrows];
          if (tile.source !== undefined) next.splice(tile.source, 1);
          next.splice(
            tile.source !== undefined && tile.source < at ? at - 1 : at,
            0,
            Number(tile.value),
          );
          setArrows(next);
          setPos(0); setTrail([0]);
          return true;
        }
        return false;
      }}
    >
      <svg
        className="robot-maze continuous-maze"
        viewBox="0 0 350 350"
        role="img"
        aria-label="Robot maze with connected paths and walls"
        data-position={pos}
      >
        <rect width="350" height="350" fill="#e9edf6" />
        {floor.map((i) => (
          <rect
            key={i}
            x={(i % 7) * 50}
            y={Math.floor(i / 7) * 50}
            width="50"
            height="50"
            fill="white"
          />
        ))}
        <polyline
          points={trail
            .map((i) => `${(i % 7) * 50 + 25},${Math.floor(i / 7) * 50 + 25}`)
            .join(" ")}
          fill="none"
          stroke="#c8d6ff"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {floor.flatMap((i) => {
          const x = i % 7,
            y = Math.floor(i / 7);
          return [
            [x * 50, y * 50, (x + 1) * 50, y * 50, i - 7],
            [x * 50, (y + 1) * 50, (x + 1) * 50, (y + 1) * 50, i + 7],
            [x * 50, y * 50, x * 50, (y + 1) * 50, x === 0 ? -1 : i - 1],
            [
              (x + 1) * 50,
              y * 50,
              (x + 1) * 50,
              (y + 1) * 50,
              x === 6 ? -1 : i + 1,
            ],
          ]
            .filter((w) => !floor.includes(w[4]))
            .map((w, k) => (
              <line
                key={`${i}:${k}`}
                x1={w[0]}
                y1={w[1]}
                x2={w[2]}
                y2={w[3]}
                stroke="#14234b"
                strokeWidth="3"
              />
            ));
        })}
        <text x="325" y="332" textAnchor="middle" fontSize="28" fill="#33987c">
          ⚑
        </text>
        <SvgCharacter index={0} x={(pos % 7) * 50 + 25} y={Math.floor(pos / 7) * 50 + 25} size={38} />
      </svg>
      {robot && (
        <>
          <div className="tile-palette">
            {symbols.map((symbol, i) => (
              <DragTile
                key={i}
                disabled={running}
                tile={{
                  kind: "arrow",
                  value: String(i),
                  label: `Arrow ${["up", "right", "down", "left"][i]}`,
                  preview: symbol,
                }}
              >
                {symbol}
              </DragTile>
            ))}
          </div>
          <p className="game-note">
            Drag arrows into your route. Drag them again to change their order.
            Each arrow moves one space.
          </p>
          <div className="route-tiles">
            {arrows.map((arrow, i) => (
              <div key={i} className="route-step">
                <DropSlot
                  target={`arrow:${i}`}
                  label={`Put an arrow before step ${i + 1}`}
                >
                  {i + 1}
                </DropSlot>
                <DragTile
                  disabled={running}
                  tile={{
                    kind: "arrow",
                    value: String(arrow),
                    source: i,
                    label: `Step ${i + 1}, ${symbols[arrow]}`,
                    preview: symbols[arrow],
                  }}
                >
                  {symbols[arrow]}
                </DragTile>
              </div>
            ))}
            <DropSlot
              target={`arrow:${arrows.length}`}
              label="Add the next arrow"
            >
              +
            </DropSlot>
          </div>
          <div className="controls">
            <button onClick={run} disabled={running || !arrows.length}>{running ? "Going…" : "Go!"}</button>
            <button
              className="secondary"
              onClick={() => setArrows(arrows.slice(0, -1))}
              disabled={running || !arrows.length}
            >
              Take back last arrow
            </button>
            <button
              className="secondary"
              disabled={running}
              onClick={() => {
                setArrows([]);
                setPos(0);
                setTrail([0]);
              }}
            >
              Erase arrows
            </button>
          </div>
        </>
      )}
    </DragBoard>
  );
}
export function SlidingGame({ p, onResult }: Props) {
  const [board, setBoard] = useState(slidingStart),
    [moves, setMoves] = useState(0);
  return (
    <DragBoard
      onDrop={(tile, target) => {
        if (tile.kind !== "sliding" || !target.startsWith("slide:"))
          return false;
        const to = Number(target.split(":")[1]),
          from = board.indexOf(Number(tile.value));
        if (board[to] !== 0 || !adjacent(from, to, 3)) return false;
        const next = [...board];
        [next[from], next[to]] = [next[to], next[from]];
        setBoard(next);
        if (board.every((n, i) => n === (i + 1) % 9))
          onResult(false, "Keep sliding until the numbers are back in order.");
        setMoves(moves + 1);
        if (next.every((n, i) => n === (i + 1) % 9))
          onResult(true, p.explanation);
        return true;
      }}
    >
      <p className="game-note">
        Moves: {moves} · Put 1, 2, 3 across the top, then 4, 5, 6, then 7, 8 and
        the empty space.
      </p>
      <div className="board sliding-board">
        {board.map((n, i) =>
          n ? (
            <DragTile
              key={i}
              tile={{
                kind: "sliding",
                value: String(n),
                label: `Slide number ${n}`,
                preview: <CharacterTile index={n - 1}>{n}</CharacterTile>,
              }}
            ><CharacterTile index={n - 1}>{n}</CharacterTile></DragTile>
          ) : (
            <DropSlot
              key={i}
              target={`slide:${i}`}
              label="Empty space"
              className="empty"
            />
          ),
        )}
      </div>
    </DragBoard>
  );
}
export function MirrorGame({ p, onResult }: Props) {
  const picture = p.round?.mirrorPattern ?? mirrorPattern;
  const reflection = p.round ? picture.map((_, i) => picture[Math.floor(i / 5) * 5 + 4 - i % 5]) : mirrorTarget;
  const [board, setBoard] = useState<number[]>(Array(25).fill(0));
  return (
    <DragBoard
      onDrop={(tile, target) => {
        if (tile.kind !== "paint" || !target.startsWith("mirror:"))
          return false;
        const next = board.map((n, i) =>
          i === Number(target.split(":")[1]) ? Number(tile.value) : n,
        );
        setBoard(next);
        if (
          board.every((n, i) => n === reflection[i]) &&
          !next.every((n, i) => n === reflection[i])
        )
          onResult(
            false,
            "You moved a friend. Check your mirror picture again!",
          );
        return true;
      }}
    >
      <div className="mirror-large">
        {[picture, board].map((pattern, side) => (
          <div key={side}>
            <p className="game-note">
              {side ? "Mirror" : "Picture"}
            </p>
            <div
              className="board mirror-board"
              style={{ gridTemplateColumns: "repeat(5,1fr)" }}
            >
              {pattern.map((n, i) =>
                side ? (
                  <DropSlot
                    key={i}
                    target={`mirror:${i}`}
                    label={`${cellLabel(i, 5)}, ${colorNames[n]}`}
                    className={`paint paint-${n}`}
                  >
                    {n ? <Character index={[0, 1, 3, 2][n]} /> : <span />}
                  </DropSlot>
                ) : (
                  <div
                    key={i}
                    className={`paint paint-${n}`}
                    aria-label={`${cellLabel(i, 5)}, ${colorNames[n]}`}
                  >
                    {n ? <Character index={[0, 1, 3, 2][n]} /> : ""}
                  </div>
                ),
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="tile-palette paint-palette">
        {colorNames.map((name, i) => (
          <DragTile
            key={i}
            tile={{
              kind: "paint",
              value: String(i),
              label: `${name} tile`,
              preview: i ? <Character index={[0, 1, 3, 2][i]} /> : "Erase",
            }}
            className={`paint paint-${i}`}
          >
            {i ? <Character index={[0, 1, 3, 2][i]} /> : "Erase"}
          </DragTile>
        ))}
      </div>
      <p className="game-note">
        Drag Pengsa, Bored, or Upalupa into a space. Use Erase to clear it.
      </p>
      <button
        onClick={() =>
          onResult(
            board.every((n, i) => n === reflection[i]),
            board.every((n, i) => n === reflection[i])
              ? p.explanation
              : "Look closely at each friend and how far it is from the middle. A mirror flips left and right!",
          )
        }
      >
        Check my picture
      </button>
    </DragBoard>
  );
}
export function LightsGame({ p, onResult }: Props) {
  const [board, setBoard] = useState(lightsStart),
    [history, setHistory] = useState<number[][]>([]);
  return (
    <>
      <div
        className="board visual-board"
        style={{ gridTemplateColumns: "repeat(4,1fr)" }}
      >
        {board.map((n, i) => (
          <button
            key={i}
            aria-label={`Light ${i + 1}, ${n ? "on" : "off"}`}
            className={n ? "light" : "dark"}
            onClick={() => {
              const next = toggleLights(board, i);
              setHistory([...history, board]);
              setBoard(next);
              if (next.every((n) => !n)) onResult(true, p.explanation);
            }}
          >
            <Character index={i} className={n ? "character-awake" : "character-asleep"} />
          </button>
        ))}
      </div>
      <div className="controls">
        <span>Moves: {history.length}</span>
        <button
          className="secondary"
          disabled={!history.length}
          onClick={() => {
            if (board.every((n) => !n))
              onResult(false, "One tap taken back. Try a different move!");
            setBoard(history[history.length - 1]);
            setHistory(history.slice(0, -1));
          }}
        >
          Take back a tap
        </button>
      </div>
    </>
  );
}
export { ShapeFittingGame as PiecesGame } from "./ShapeFittingGame";
