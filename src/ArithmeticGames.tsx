import { CheckAnswer } from "./PuzzleActions";
import { useState } from "react";
import { DragBoard, DragTile, DropSlot, type Tile } from "./DragTiles";

import { evaluateTarget, targetSigns as operations, type TargetToken } from "./TargetModel";
import type { Puzzle } from "./data";
export function TargetGame({ p, onResult }: { p: Puzzle; onResult: (ok: boolean, text?: string) => void }) {
  const numbers = p.round?.targetNumbers ?? [2, 3, 4, 6], targetValue = p.round?.targetValue ?? 24;
  const [tokens, setTokens] = useState<TargetToken[]>([]);
  const used = new Set(tokens.flatMap(token => token.numberId === undefined ? [] : [token.numberId]));
  const add = (tile: Tile, target: string) => {
    const placed = tile.kind === "target-token";
    if (!placed && tile.kind !== "target-number" && tile.kind !== "target-sign") return false;
    if (placed && (tile.source === undefined || !tokens[tile.source])) return false;
    if (target === "remove") {
      if (!placed) return false;
      setTokens(current => current.filter((_, index) => index !== tile.source));
      return true;
    }
    if (!target.startsWith("insert:")) return false;
    let index = Number(target.slice(7));
    if (!Number.isInteger(index) || index < 0 || index > tokens.length || !placed && tokens.length >= 21) return false;
    let token: TargetToken;
    if (placed) token = tokens[tile.source!];
    else if (tile.kind === "target-number") {
      if (tile.source === undefined || used.has(tile.source) || numbers[tile.source] === undefined) return false;
      token = { value: String(numbers[tile.source]), numberId: tile.source };
    } else {
      if (!operations.includes(tile.value)) return false;
      token = { value: tile.value };
    }
    const next = tokens.filter((_, i) => !placed || i !== tile.source);
    if (placed && tile.source! < index) index--;
    next.splice(index, 0, token);
    setTokens(next);
    return true;
  };
  const check = () => { const result = evaluateTarget(tokens, numbers, targetValue); onResult(result.ok, result.text); };
  return <DragBoard onDrop={add}>
    <div className="target-heading"><span>Use every number once</span><strong>→ {targetValue}</strong></div>
    <div className="tile-palette target-number-palette" aria-label="Given number tiles">
      {numbers.map((number, id) => <DragTile key={id} disabled={used.has(id)} tile={{ kind: "target-number", value: String(number), source: id, label: `Number ${number}, tile ${id + 1}` }} />)}
    </div>
    <div className="tile-palette" aria-label="Sign tiles">
      {operations.map(value => <DragTile key={value} tile={{ kind: "target-sign", value, label: `Sign ${value}` }} />)}
    </div>
    <div className={`expression-builder target-builder ${tokens.length ? "" : "target-empty"}`} aria-label="Your math line">
      {Array.from({ length: tokens.length + 1 }, (_, i) => <span className="expression-part" key={i}>
        <DropSlot target={`insert:${i}`} label={`Put a tile in space ${i + 1}`} className="insertion-slot">{tokens.length ? "↓" : "Drag tiles here"}</DropSlot>
        {i < tokens.length && <DragTile tile={{ kind: "target-token", value: tokens[i].value, source: i, label: `Tile ${tokens[i].value} in space ${i + 1}` }} className={tokens[i].numberId === undefined ? "" : "target-number"} />}
      </span>)}
      <span className="target-equals">= {targetValue}</span>
    </div>
    <DropSlot target="remove" label="Return a tile" className="return-zone">↩ Return a tile</DropSlot>
    <div className="controls"><CheckAnswer onClick={check} disabled={used.size !== numbers.length}>Check my answer</CheckAnswer><button className="secondary" disabled={!tokens.length} onClick={() => setTokens([])}>Clear</button></div>
  </DragBoard>;
}

export function MissingSignsGame({
  onResult,
}: {
  onResult: (ok: boolean, text?: string) => void;
}) {
  const [signs, setSigns] = useState(["", ""]);
  return (
    <DragBoard
      onDrop={(tile, target) => {
        if (tile.kind !== "sign" || !target.startsWith("sign:")) return false;
        setSigns((current) =>
          current.map((value, i) =>
            i === Number(target.split(":")[1]) ? tile.value : value,
          ),
        );
        return true;
      }}
    >
      <div className="sign-equation">
        <span>(8</span>
        <DropSlot target="sign:0" label={`First sign, ${signs[0] || "empty"}`}>
          {signs[0] || "?"}
        </DropSlot>
        <span>3)</span>
        <DropSlot target="sign:1" label={`Second sign, ${signs[1] || "empty"}`}>
          {signs[1] || "?"}
        </DropSlot>
        <span>3</span>
        <span>= 15</span>
      </div>
      <p className="game-note">
        Drag a sign into each space. Start with 8. Do the first sign, then the
        second.
      </p>
      <div className="tile-palette">
        {operations.slice(0, 4).map((value) => (
          <DragTile
            key={value}
            tile={{ kind: "sign", value, label: `Sign ${value}` }}
          />
        ))}
      </div>
      <div className="controls">
        <CheckAnswer
          disabled={signs.some((s) => !s)}
          onClick={() =>
            onResult(
              signs.join() === "−,×",
              signs.join() === "−,×"
                ? "8 − 3 = 5. Then 5 × 3 = 15, just like 5 + 5 + 5!"
                : "Start with 8. Try the first sign, then the second. Pick new signs to get 15.",
            )
          }
        >
          Check my signs
        </CheckAnswer>
        <button className="secondary" onClick={() => setSigns(["", ""])}>
          Erase signs
        </button>
      </div>
    </DragBoard>
  );
}
