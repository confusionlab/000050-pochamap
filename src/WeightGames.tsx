import { useEffect, useRef, useState } from "react";
import { DragBoard, DragTile, DropSlot, TileAnswer } from "./DragTiles";
import { Character, SvgCharacter } from "./Characters";

type Outcome = "left" | "right" | "balanced";

export function BalanceScale({
  left,
  right,
  outcome,
  weights = false,
  label,
  weighing,
}: {
  left: (string | number)[];
  right: (string | number)[];
  outcome?: Outcome;
  weights?: boolean;
  label: string;
  weighing?: number;
}) {
  const scale = useRef<SVGSVGElement>(null);
  const tilt = outcome === "left" ? 24 : outcome === "right" ? -24 : 0;
  const angle = (-Math.atan(tilt / 100) * 180) / Math.PI;
  useEffect(() => {
    if (
      !weighing ||
      !outcome ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const animations: Animation[] = [];
    const beam = scale.current?.querySelector(".scale-beam");
    if (beam)
      animations.push(
        beam.animate(
          [
            { transform: "rotate(0deg)" },
            {
              transform: `rotate(${angle ? angle * 1.15 : -3}deg)`,
              offset: 0.55,
            },
            {
              transform: `rotate(${angle ? angle * 0.93 : 2}deg)`,
              offset: 0.8,
            },
            { transform: `rotate(${angle}deg)` },
          ],
          { duration: 1000, easing: "ease-in-out" },
        ),
      );
    scale.current?.querySelectorAll(".scale-pan").forEach((pan, side) => {
      const distance = side ? -tilt : tilt;
      animations.push(
        pan.animate(
          [
            { transform: "translateY(0px)" },
            {
              transform: `translateY(${distance ? distance * 1.15 : side ? 5 : -5}px)`,
              offset: 0.55,
            },
            {
              transform: `translateY(${distance ? distance * 0.93 : side ? -3 : 3}px)`,
              offset: 0.8,
            },
            { transform: `translateY(${distance}px)` },
          ],
          { duration: 1000, easing: "ease-in-out" },
        ),
      );
    });
    return () => animations.forEach((animation) => animation.cancel());
  }, [weighing, outcome, angle, tilt]);
  return (
    <svg
      ref={scale}
      className="balance-scale"
      viewBox="0 0 360 200"
      role="img"
      aria-label={label}
    >
      <path
        d="M180 58V165M145 170H215"
        stroke="#14234b"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        className="scale-beam"
        style={{
          transform: `rotate(${angle}deg)`,
          transformOrigin: "180px 52px",
        }}
        d="M80 52L280 52"
        stroke="#1738c5"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <circle
        cx="180"
        cy="52"
        r="10"
        fill="#f6b52d"
        stroke="#14234b"
        strokeWidth="3"
      />
      {[left, right].map((items, side) => {
        const x = side ? 280 : 80;
        const y = 52;
        return (
          <g
            key={side}
            className="scale-pan"
            style={{ transform: `translateY(${side ? -tilt : tilt}px)` }}
          >
            <path
              d={`M${x} ${y}L${x - 57} ${y + 76}M${x} ${y}L${x + 57} ${y + 76}`}
              stroke="#94a0be"
              strokeWidth="2"
            />
            <path
              d={`M${x - 60} ${y + 76}Q${x} ${y + 108} ${x + 60} ${y + 76}Z`}
              fill={side ? "#d9e8ff" : "#ffe8b0"}
              stroke="#14234b"
              strokeWidth="3"
            />
            {items.map((item, i) =>
              weights ? (
                <g key={item}>
                  <SvgCharacter index={String(item).charCodeAt(0) - 65} x={x} y={y + 39} size={64} />
                  <text
                    x={x}
                    y={y + 74}
                    textAnchor="middle"
                    fill="#14234b"
                    fontSize="13"
                    fontWeight="700"
                  >
                    {item}
                  </text>
                </g>
              ) : (
                <g
                  key={item}
                  transform={`translate(${x - (Math.min(items.length, 4) - 1) * 12 + (i % 4) * 24},${y + 63 - Math.floor(i / 4) * 24})`}
                >
                  <circle
                    r="11"
                    fill="#f6b52d"
                    stroke="#976300"
                    strokeWidth="2"
                  />
                  <SvgCharacter index={Number(item) - 1} x={0} y={-2} size={15} />
                  <text
                    textAnchor="middle"
                    y="10"
                    fill="#14234b"
                    fontSize="8"
                    fontWeight="700"
                  >
                    {item}
                  </text>
                </g>
              ),
            )}
          </g>
        );
      })}
      {!weights && (
        <>
          <text x="80" y="193" textAnchor="middle" fontSize="13" fill="#526080">
            Left side · {left.length} {left.length === 1 ? "coin" : "coins"}
          </text>
          <text
            x="280"
            y="193"
            textAnchor="middle"
            fontSize="13"
            fill="#526080"
          >
            Right side · {right.length} {right.length === 1 ? "coin" : "coins"}
          </text>
        </>
      )}
    </svg>
  );
}

export function HeaviestGame({
  onResult,
}: {
  onResult: (ok: boolean, text?: string) => void;
}) {
  return (
    <>
      <div className="weight-clues">
        {[
          ["A", "B"],
          ["B", "C"],
          ["D", "A"],
        ].map(([left, right]) => (
          <figure key={left}>
            <BalanceScale
              left={[left]}
              right={[right]}
              outcome="left"
              weights
              label={`${left} is heavier than ${right}; its side of the scale goes down.`}
            />
            <figcaption>
              {left} is heavier than {right}
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="game-note">
        Who is the heaviest?
      </p>
      <div className="weight-choices">
        {["A", "B", "C", "D"].map((label) => (
          <button
            key={label}
            aria-label={`Friend ${label}`}
            onClick={() =>
              onResult(
                label === "D",
                label === "D"
                  ? "D is heavier than A, A is heavier than B, and B is heavier than C."
                  : "Look at the sides that go down. Is another friend heavier?",
              )
            }
          >
            <Character index={label.charCodeAt(0) - 65} />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </>
  );
}

export function OddCoinGame({
  onResult,
}: {
  onResult: (ok: boolean, text?: string) => void;
}) {
  const [heavy] = useState(() => Math.floor(Math.random() * 8) + 1);
  const [coins, setCoins] = useState<("left" | "right" | null)[]>(
    Array(8).fill(null),
  );
  const [history, setHistory] = useState<
    { left: number[]; right: number[]; outcome: Outcome }[]
  >([]);
  const [reading, setReading] = useState<Outcome>();
  const [message, setMessage] = useState(
    "Drag coins onto each side of the scale. Put the same number on each side.",
  );
  const [solved, setSolved] = useState(false);
  const left = coins.flatMap((s, i) => (s === "left" ? [i + 1] : []));
  const right = coins.flatMap((s, i) => (s === "right" ? [i + 1] : []));
  const describe = (outcome: Outcome) =>
    outcome === "balanced"
      ? "Both sides weigh the same."
      : `${outcome === "left" ? "Left" : "Right"} side is heavier.`;
  const weigh = () => {
    if (solved) return;
    if (!left.length || left.length !== right.length) {
      setMessage(
        "Put the same number of coins on each side. Each side needs at least 1 coin. You haven’t used a try yet.",
      );
      return;
    }
    const outcome = left.includes(heavy)
      ? "left"
      : right.includes(heavy)
        ? "right"
        : "balanced";
    setHistory([...history, { left, right, outcome }]);
    setReading(outcome);
    setMessage(
      `${describe(outcome)} Try different coins, or make your guess. You can try the scale as often as you like.`,
    );
  };
  return (
    <>
      <DragBoard
        onDrop={(tile, target) => {
          if (
            tile.kind !== "scale-coin" ||
            solved ||
            !["left", "right", "tray"].includes(target)
          )
            return false;
          setCoins((current) =>
            current.map((side, i) =>
              i + 1 === Number(tile.value)
                ? target === "tray"
                  ? null
                  : (target as "left" | "right")
                : side,
            ),
          );
          setReading(undefined);
          setMessage(
            "Coins moved! Put the same number on each side, then try the scale.",
          );
          return true;
        }}
      >
        <div className="coin-workbench">
          <div className="coin-scale-stage">
            <BalanceScale
              left={left}
              right={right}
              outcome={reading}
              weighing={history.length}
              label={
                reading
                  ? describe(reading)
                  : "The scale is ready. Add coins, then try it."
              }
            />
            <DropSlot
              target="left"
              label="Left side of the scale"
              className="pan-drop pan-left"
              disabled={solved}
            >
              <span className="sr-only">Drop on the left side</span>
            </DropSlot>
            <DropSlot
              target="right"
              label="Right side of the scale"
              className="pan-drop pan-right"
              disabled={solved}
            >
              <span className="sr-only">Drop on the right side</span>
            </DropSlot>
          </div>
          <p className="game-note">
            Drag coins to the left or right side above. Or tap a coin, then tap
            a side.
          </p>
          <div className="coin-bank">
            {coins.map((pan, i) => (
              <DragTile
                key={i}
                tile={{
                  kind: "scale-coin",
                  value: String(i + 1),
                  label: `Coin ${i + 1}, ${pan ? `${pan} side` : "not on the scale"}`,
                }}
                className={`coin-button ${pan || "off"}`}
                disabled={solved}
              >
                <Character index={i} />
                <span>{i + 1}</span>
                <small>{pan || "waiting"}</small>
              </DragTile>
            ))}
          </div>
          <DropSlot
            target="tray"
            label="Put a coin back"
            className="return-zone"
            disabled={solved}
          >
            Put a coin back here
          </DropSlot>
          <p className="game-note" role="status">
            {message}
          </p>
          <div className="controls">
            <button onClick={weigh} disabled={solved}>
              Try scale ({history.length})
            </button>
            <button
              className="secondary"
              disabled={solved}
              onClick={() => {
                setCoins(Array(8).fill(null));
                setReading(undefined);
                setMessage(
                  "Coins put back! Drag your next coins to the two sides.",
                );
              }}
            >
              Put all coins back
            </button>
          </div>
        </div>
      </DragBoard>
      {!!history.length && (
        <ol className="weighing-history" aria-label="Your scale clues">
          {history.map((h, i) => (
            <li key={i}>
              <strong>
                Left: {h.left.join(", ")} · Right: {h.right.join(", ")}
              </strong>
              <span>{describe(h.outcome)}</span>
            </li>
          ))}
        </ol>
      )}
      <TileAnswer
        count={1}
        kind="coin"
        palette={Array.from({ length: 8 }, (_, i) => String(i + 1))}
        label="Your coin"
        action="Make your guess"
        disabled={solved}
        onAnswer={(answer) => {
          const n = Number(answer);
          setSolved(n === heavy);
          onResult(
            n === heavy,
            n === heavy
              ? `Coin ${heavy} is the heavier coin. You tried the scale ${history.length} ${history.length === 1 ? "time" : "times"}!`
              : "That isn’t the heavy coin. Look at your scale clues and pick again.",
          );
        }}
      />
    </>
  );
}
