import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Puzzle } from "./data";
import { SvgCharacter } from "./Characters";
import {
  shapePuzzles,
  shapeStarts,
  transformed,
  bounds,
  fits,
  snap,
  type ShapePosition,
  type XY,
} from "./ShapeModel";
type Drag = {
  id: number;
  pointerId: number;
  start: XY;
  origin: ShapePosition;
  client: XY;
  moved: boolean;
};
export function ShapeFittingGame({
  p,
  onResult,
}: {
  p: Puzzle;
  onResult: (ok: boolean, text?: string) => void;
}) {
  const puzzle = shapePuzzles[p.id],
    svg = useRef<SVGSVGElement>(null),
    [positions, setPositions] = useState<ShapePosition[]>(() =>
      shapeStarts[p.id].map((p) => ({ ...p })),
    ),
    live = useRef(positions),
    active = useRef<Drag | null>(null),
    [dragging, setDragging] = useState<number | null>(null),
    [announcement, announce] = useState(""),
    [focused, setFocused] = useState<number | null>(null);
  function point(client: XY): XY {
    const r = svg.current!.getBoundingClientRect();
    return {
      x: ((client.x - r.left) / r.width) * puzzle.width,
      y: ((client.y - r.top) / r.height) * puzzle.height,
    };
  }
  function update(next: ShapePosition[]) {
    const wasDone = live.current.every((p) => p.fitted),
      done = next.every((p) => p.fitted);
    live.current = next;
    setPositions(next);
    if (done) onResult(true, p.explanation);
    else if (wasDone)
      onResult(false, "You moved a shape. Fill the outline again!");
  }
  function clamp(index: number, p: ShapePosition) {
    const b = bounds(transformed(puzzle.shapes[index], p));
    return {
      ...p,
      x:
        p.x +
        Math.max(0, 0.03 - b.left) -
        Math.max(0, b.right - puzzle.width + 0.03),
      y:
        p.y +
        Math.max(0, 0.03 - b.top) -
        Math.max(0, b.bottom - puzzle.height + 0.03),
    };
  }
  function rotate(index: number) {
    const next = live.current.map((p, i) =>
      i === index
        ? clamp(i, { ...p, turn: (p.turn + 1) % 8, fitted: false })
        : p,
    );
    if (live.current[index].fitted && fits(puzzle, next, index, next[index]))
      next[index].fitted = true;
    update(next);
    announce(`Shape ${puzzle.shapes[index].name} turned 45 degrees.`);
  }
  function move() {
    const drag = active.current;
    if (!drag) return;
    const at = point(drag.client);
    const p = clamp(drag.id, {
      ...drag.origin,
      x: drag.origin.x + at.x - drag.start.x,
      y: drag.origin.y + at.y - drag.start.y,
      fitted: false,
    });
    update(live.current.map((old, i) => (i === drag.id ? p : old)));
  }
  useEffect(() => {
    if (dragging === null) return;
    let frame: number;
    function scroll() {
      const drag = active.current,
        modal = svg.current?.closest<HTMLElement>(".modal");
      if (drag && modal) {
        const r = modal.getBoundingClientRect();
        const delta =
          drag.client.y < r.top + 45
            ? -8
            : drag.client.y > r.bottom - 45
              ? 8
              : 0;
        if (
          delta &&
          drag.moved &&
          drag.client.x >= r.left &&
          drag.client.x <= r.right
        ) {
          const before = modal.scrollTop;
          modal.scrollTop += delta;
          if (before !== modal.scrollTop) move();
        }
      }
      frame = requestAnimationFrame(scroll);
    }
    frame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(frame);
  }, [dragging]);
  function down(event: PointerEvent<HTMLButtonElement>, id: number) {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.focus();
    const client = { x: event.clientX, y: event.clientY };
    active.current = {
      id,
      pointerId: event.pointerId,
      start: point(client),
      origin: { ...live.current[id] },
      client,
      moved: false,
    };
    svg.current!.setPointerCapture(event.pointerId);
    setDragging(id);
  }
  function release(event: PointerEvent<SVGSVGElement>) {
    const drag = active.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    active.current = null;
    setDragging(null);
    if (svg.current!.hasPointerCapture(event.pointerId))
      svg.current!.releasePointerCapture(event.pointerId);
    if (!drag.moved) {
      rotate(drag.id);
      return;
    }
    const current = live.current[drag.id],
      snapped = snap(puzzle, live.current, drag.id, current);
    if (snapped) {
      update(
        live.current.map((p, i) =>
          i === drag.id ? { ...snapped, fitted: true } : p,
        ),
      );
      announce("Shape fitted.");
    } else {
      const t = puzzle.target,
        b = bounds(transformed(puzzle.shapes[drag.id], current)),
        overTarget =
          b.right > t.x &&
          b.left < t.x + t.width &&
          b.bottom > t.y &&
          b.top < t.y + t.height;
      if (overTarget) {
        update(live.current.map((p, i) => (i === drag.id ? drag.origin : p)));
        if (!live.current.every((p) => p.fitted))
          onResult(
            false,
            "That shape does not fit there yet. Tap to turn it, then try again.",
          );
        announce("Shape returned to its last spot.");
      } else announce("Shape moved.");
    }
  }
  function cancel() {
    const drag = active.current;
    if (drag)
      update(live.current.map((p, i) => (i === drag.id ? drag.origin : p)));
    active.current = null;
    setDragging(null);
  }
  const order = positions
    .map((_, i) => i)
    .sort((a, b) => Number(a === dragging) - Number(b === dragging));
  return (
    <>
      <p className="game-note shape-instructions">Tap to turn. Drag to fit.</p>
      <div
        className="shape-workspace"
        role="group"
        aria-label="Shape fitting game. Click a shape to turn 45 degrees. Drag to fit the outline. With a keyboard, use Enter to turn and arrow keys to move."
      >
        <svg
          ref={svg}
          className="shape-fitting-stage"
          viewBox={`0 0 ${puzzle.width} ${puzzle.height}`}
          aria-hidden="true"
          onPointerMove={(event) => {
            const drag = active.current;
            if (!drag || drag.pointerId !== event.pointerId) return;
            const before = point(drag.client);
            drag.client = { x: event.clientX, y: event.clientY };
            const at = point(drag.client);
            if (
              (Math.hypot(at.x - drag.start.x, at.y - drag.start.y) *
                svg.current!.getBoundingClientRect().width) /
                puzzle.width >
              5
            )
              drag.moved = true;
            if (drag.moved && (at.x !== before.x || at.y !== before.y)) move();
          }}
          onPointerUp={release}
          onPointerCancel={cancel}
          onLostPointerCapture={() => {
            if (active.current) cancel();
          }}
        >
          <rect
            className="shape-target"
            x={puzzle.target.x}
            y={puzzle.target.y}
            width={puzzle.target.width}
            height={puzzle.target.height}
            rx=".035"
            fill="#f0f3fc"
            stroke="#1738c5"
            strokeWidth=".04"
            strokeDasharray=".12 .09"
          />
          {order.map((i) => {
            const shape = puzzle.shapes[i],
              p = positions[i];
            return (
              <g key={i}>
              <polygon
                key={i}
                data-piece={i}
                data-x={p.x}
                data-y={p.y}
                data-angle={p.turn * 45}
                data-fitted={p.fitted}
                className={`shape-piece ${p.fitted ? "fitted" : ""} ${i === dragging ? "held" : ""} ${i === focused ? "focused" : ""}`}
                points={transformed(shape, p)
                  .map((p) => `${p.x},${p.y}`)
                  .join(" ")}
                fill={shape.color}
                stroke="white"
                strokeWidth=".028"
                strokeLinejoin="round"
              />
              <SvgCharacter index={i} x={p.x} y={p.y} size={i < 2 ? 0.65 : 0.38} angle={p.turn * 45} />
              </g>
            );
          })}
        </svg>
        {order.map((i) => {
          const shape = puzzle.shapes[i],
            position = positions[i],
            points = transformed(shape, position),
            b = bounds(points),
            width = b.right - b.left,
            height = b.bottom - b.top;
          return (
            <button
              key={i}
              type="button"
              className="shape-hit"
              aria-label={`Shape ${shape.name}, ${shape.label}, ${position.fitted ? "fitted" : "ready to move"}`}
              style={{
                left: `${(b.left / puzzle.width) * 100}%`,
                top: `${(b.top / puzzle.height) * 100}%`,
                width: `${(width / puzzle.width) * 100}%`,
                height: `${(height / puzzle.height) * 100}%`,
                clipPath: `polygon(${points.map((p) => `${((p.x - b.left) / width) * 100}% ${((p.y - b.top) / height) * 100}%`).join(",")})`,
                zIndex: i === dragging ? 3 : 2,
              }}
              onFocus={() => setFocused(i)}
              onBlur={() => setFocused(null)}
              onPointerDown={(event) => down(event, i)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  rotate(i);
                } else if (event.key.startsWith("Arrow")) {
                  event.preventDefault();
                  const step = event.shiftKey ? 0.1 : 0.5,
                    d =
                      event.key === "ArrowLeft"
                        ? [-step, 0]
                        : event.key === "ArrowRight"
                          ? [step, 0]
                          : event.key === "ArrowUp"
                            ? [0, -step]
                            : [0, step],
                    current = live.current[i],
                    candidate = clamp(i, {
                      ...current,
                      x: current.x + d[0],
                      y: current.y + d[1],
                      fitted: false,
                    }),
                    snapped = snap(puzzle, live.current, i, candidate);
                  update(
                    live.current.map((p, k) =>
                      k === i
                        ? snapped
                          ? { ...snapped, fitted: true }
                          : candidate
                        : p,
                    ),
                  );
                }
              }}
            />
          );
        })}
      </div>
      <p className="shape-progress" role="status">
        {positions.filter((p) => p.fitted).length} / {positions.length}{" "}
        <span aria-hidden="true">✓</span>
        <span className="sr-only">shapes fitted</span>
      </p>
      <span className="sr-only" role="status">
        {announcement}
      </span>
    </>
  );
}
