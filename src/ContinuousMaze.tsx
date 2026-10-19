import { useMemo, useRef, useState, type PointerEvent } from "react";
import type { Puzzle } from "./data";
import { SvgCharacter } from "./Characters";
import {
  mazeModels,
  makeMaze,
  center,
  distance,
  canStand,
  wallDistance,
  markerRadius,
  type Point,
} from "./MazeModel";
type Run = { point: Point; keys: number[]; trail: Point[]; solved: boolean };
export function ContinuousMaze({
  p,
  onResult,
}: {
  p: Puzzle;
  onResult: (ok: boolean, text?: string) => void;
}) {
  const maze = useMemo(() => p.round ? makeMaze(p.round.seed, p.id === 16) : mazeModels[p.id as 15 | 16], [p]),
    start = center(0, maze.size),
    [run, setRun] = useState<Run>({
      point: start,
      keys: [],
      trail: [start],
      solved: false,
    });
  const live = useRef(run),
    drag = useRef<{ id: number; offset: Point; warned: boolean } | null>(null);
  function commit(next: Run) {
    live.current = next;
    setRun(next);
  }
  function collect(next: Run) {
    maze.keys.forEach((room, key) => {
      if (
        !next.keys.includes(key) &&
        distance(next.point, center(room, maze.size)) < 0.34
      )
        next.keys = [...next.keys, key];
    });
    if (
      !next.solved &&
      distance(next.point, center(maze.goal, maze.size)) < 0.3
    ) {
      next.solved = true;
      onResult(true, p.explanation);
    }
  }
  function travel(target: Point) {
    const current = live.current;
    if (current.solved) return;
    const steps = Math.ceil(distance(current.point, target) / 0.04);
    if (!steps) return;
    const delta = {
        x: (target.x - current.point.x) / steps,
        y: (target.y - current.point.y) / steps,
      },
      next = {
        ...current,
        point: { ...current.point },
        keys: [...current.keys],
        trail: [...current.trail],
      };
    for (let i = 0; i < steps; i++) {
      const wanted = { x: next.point.x + delta.x, y: next.point.y + delta.y };
      let candidate = wanted;
      if (!canStand(maze, candidate, next.keys)) {
        const alongX = { x: wanted.x, y: next.point.y },
          alongY = { x: next.point.x, y: wanted.y };
        candidate = canStand(maze, alongX, next.keys)
          ? alongX
          : canStand(maze, alongY, next.keys)
            ? alongY
            : next.point;
        if (drag.current && !drag.current.warned) {
          const gate = maze.walls.find(
            (w) =>
              w.key !== undefined &&
              !next.keys.includes(w.key) &&
              wallDistance(wanted, w) < markerRadius,
          );
          if (gate) {
            drag.current.warned = true;
            onResult(
              false,
              `Find key ${gate.key === 0 ? "A" : "B"} to open this door.`,
            );
          }
        }
      }
      next.point = candidate;
      collect(next);
      if (distance(next.point, next.trail[next.trail.length - 1]) > 0.08)
        next.trail.push({ ...next.point });
      if (next.solved) break;
    }
    commit(next);
  }
  function pointer(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * (maze.size + 0.16) - 0.08,
      y: ((event.clientY - rect.top) / rect.height) * (maze.size + 0.16) - 0.08,
    };
  }
  return (
    <>
      <div className="continuous-maze-wrap">
        <svg
          className="continuous-maze"
          viewBox={`-.08 -.08 ${maze.size + 0.16} ${maze.size + 0.16}`}
          tabIndex={0}
          role="group"
          aria-label="Maze. Drag Pochaco along the corridors to the flag. You can also use the arrow keys."
          data-maze-size={maze.size}
          data-marker-x={run.point.x}
          data-marker-y={run.point.y}
          data-keys={run.keys.join(",")}
          onPointerDown={(event) => {
            if (event.button !== 0 || live.current.solved) return;
            const at = pointer(event);
            if (distance(at, live.current.point) > 0.65) return;
            event.preventDefault();
            event.currentTarget.focus();
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = {
              id: event.pointerId,
              offset: {
                x: live.current.point.x - at.x,
                y: live.current.point.y - at.y,
              },
              warned: false,
            };
          }}
          onPointerMove={(event) => {
            if (drag.current?.id !== event.pointerId) return;
            const at = pointer(event);
            travel({
              x: Math.max(
                -0.5,
                Math.min(maze.size + 0.5, at.x + drag.current.offset.x),
              ),
              y: Math.max(
                -0.5,
                Math.min(maze.size + 0.5, at.y + drag.current.offset.y),
              ),
            });
          }}
          onPointerUp={(event) => {
            if (drag.current?.id !== event.pointerId) return;
            drag.current = null;
            if (event.currentTarget.hasPointerCapture(event.pointerId))
              event.currentTarget.releasePointerCapture(event.pointerId);
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
          onKeyDown={(event) => {
            if (live.current.solved) return;
            const directions: Record<string, Point> = {
              ArrowUp: { x: 0, y: -1 },
              ArrowRight: { x: 1, y: 0 },
              ArrowDown: { x: 0, y: 1 },
              ArrowLeft: { x: -1, y: 0 },
            };
            const d = directions[event.key];
            if (!d) return;
            event.preventDefault();
            const at = live.current.point,
              room = Math.floor(at.y) * maze.size + Math.floor(at.x),
              to = room + d.y * maze.size + d.x;
            if (!maze.links[room]?.includes(to)) return;
            const door = maze.doors.find(
              (g) =>
                (g.a === room && g.b === to) || (g.b === room && g.a === to),
            );
            if (door && !live.current.keys.includes(door.key)) {
              onResult(
                false,
                `Find key ${door.key === 0 ? "A" : "B"} to open this door.`,
              );
              return;
            }
            const next = {
              ...live.current,
              point: center(to, maze.size),
              keys: [...live.current.keys],
              trail: [...live.current.trail, center(to, maze.size)],
            };
            collect(next);
            commit(next);
          }}
        >
          <rect x="0" y="0" width={maze.size} height={maze.size} fill="white" />
          <polyline
            points={run.trail.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke="#c8d6ff"
            strokeWidth=".18"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {maze.walls
            .filter((w) => w.key === undefined)
            .map((w, i) => (
              <line
                key={i}
                x1={w.x1}
                y1={w.y1}
                x2={w.x2}
                y2={w.y2}
                stroke="#14234b"
                strokeWidth=".065"
                strokeLinecap="round"
              />
            ))}
          {maze.walls
            .filter((w) => w.key !== undefined)
            .map((w) => (
              <g
                key={w.key}
                className={
                  run.keys.includes(w.key!)
                    ? "maze-door-open"
                    : "maze-door-locked"
                }
              >
                <line
                  x1={w.x1}
                  y1={w.y1}
                  x2={w.x2}
                  y2={w.y2}
                  stroke={run.keys.includes(w.key!) ? "#b7dfcd" : "#f0ad23"}
                  strokeWidth={run.keys.includes(w.key!) ? ".025" : ".11"}
                />
                <text
                  x={(w.x1 + w.x2) / 2}
                  y={(w.y1 + w.y2) / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize=".28"
                  fill="#6d4900"
                >
                  {run.keys.includes(w.key!) ? "✓" : w.key === 0 ? "A" : "B"}
                </text>
              </g>
            ))}
          {maze.keys.map((room, key) => {
            const at = center(room, maze.size);
            return (
              !run.keys.includes(key) && (
                <g key={key} className="maze-key" data-key={key}>
                  <text
                    x={at.x}
                    y={at.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize=".5"
                    fill="#aa7200"
                  >
                    ⚿
                  </text>
                  <text
                    x={at.x + 0.27}
                    y={at.y + 0.2}
                    fontSize=".2"
                    fill="#6d4900"
                  >
                    {key === 0 ? "A" : "B"}
                  </text>
                </g>
              )
            );
          })}
          <text
            x={center(maze.goal, maze.size).x}
            y={center(maze.goal, maze.size).y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize=".6"
            fill="#33987c"
          >
            ⚑
          </text>
          <circle
            className="maze-marker"
            cx={run.point.x}
            cy={run.point.y}
            r={markerRadius}
            fill="#1738c5"
            stroke="white"
            strokeWidth=".045"
          />
          <SvgCharacter index={0} x={run.point.x} y={run.point.y} size={markerRadius * 2.8} />
        </svg>
      </div>
      <p className="game-note">
        Hold Pochaco and drag along the paths. You can keep holding as you
        turn corners.
      </p>
      {maze.keys.length > 0 && (
        <p className="game-note" role="status">
          Keys: A {run.keys.includes(0) ? "✓" : "—"} · B{" "}
          {run.keys.includes(1) ? "✓" : "—"}
        </p>
      )}
    </>
  );
}
