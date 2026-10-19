import { CheckAnswer } from "./PuzzleActions";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type Tile = {
  value: string;
  kind: string;
  source?: number;
  label?: string;
  preview?: ReactNode;
};
type DragState = {
  tile: Tile;
  x: number;
  y: number;
  startX: number;
  startY: number;
  target: string | null;
};
const DragContext = createContext<{
  selected: Tile | null;
  drag: DragState | null;
  select: (tile: Tile | null) => void;
  start: (tile: Tile, x: number, y: number) => void;
  move: (x: number, y: number) => void;
  finish: (x: number, y: number) => boolean;
  cancel: () => void;
  place: (target: string) => void;
} | null>(null);

function useDrag() {
  const context = useContext(DragContext);
  if (!context) throw new Error("Drag tiles need a board.");
  return context;
}

export function DragBoard({
  children,
  onDrop,
}: {
  children: ReactNode;
  onDrop: (tile: Tile, target: string) => boolean;
}) {
  const board = useRef<HTMLDivElement>(null);
  const active = useRef<DragState | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [selected, select] = useState<Tile | null>(null);
  const [announcement, announce] = useState("");
  const targetAt = (x: number, y: number) => {
    for (const element of document.elementsFromPoint(x, y)) {
      const target = element.closest<HTMLElement>("[data-drop-target]");
      if (target && board.current?.contains(target))
        return target.dataset.dropTarget || null;
    }
    return null;
  };
  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return;
    let frame: number;
    const scroll = () => {
      const state = active.current;
      const modal = board.current?.closest<HTMLElement>(".modal");
      if (state && modal) {
        const bounds = modal.getBoundingClientRect();
        if (state.x >= bounds.left && state.x <= bounds.right) {
          const delta =
            state.y < bounds.top + 45
              ? -7
              : state.y > bounds.bottom - 45
                ? 7
                : 0;
          if (delta) modal.scrollTop += delta;
        }
      }
      frame = requestAnimationFrame(scroll);
    };
    frame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(frame);
  }, [dragging]);
  const place = (tile: Tile, target: string) => {
    if (onDrop(tile, target)) {
      select(null);
      announce(`${tile.label || tile.value} placed.`);
    } else announce("That tile doesn’t fit there. Try another space.");
  };
  return (
    <DragContext.Provider
      value={{
        selected,
        drag,
        select: (tile) => {
          select(tile);
          announce(
            tile
              ? `${tile.label || tile.value} selected. Pick a space with a dashed edge.`
              : "",
          );
        },
        start: (tile, x, y) => {
          const state = { tile, x, y, startX: x, startY: y, target: null };
          active.current = state;
          setDrag(state);
        },
        move: (x, y) => {
          if (active.current) {
            active.current = {
              ...active.current,
              x,
              y,
              target: targetAt(x, y),
            };
            setDrag(active.current);
          }
        },
        finish: (x, y) => {
          const state = active.current;
          const moved =
            !!state && Math.hypot(x - state.startX, y - state.startY) >= 6;
          const target = targetAt(x, y);
          if (state && moved) {
            if (target) place(state.tile, target);
            else
              announce(
                "Drop into a space with a dashed edge. Your tile went back, so you can try again.",
              );
          }
          active.current = null;
          setDrag(null);
          return moved;
        },
        cancel: () => {
          active.current = null;
          setDrag(null);
        },
        place: (target) => {
          if (selected) place(selected, target);
        },
      }}
    >
      <div className="drag-board" ref={board}>
        {children}
        <p className="sr-only" aria-live="polite">
          {announcement ||
            (selected
              ? `${selected.label || selected.value} selected. Pick a space with a dashed edge.`
              : "")}
        </p>
      </div>
      {drag && (
        <div
          className="tile-ghost"
          style={{ left: drag.x, top: drag.y }}
          aria-hidden="true"
        >
          {drag.tile.preview || drag.tile.value}
        </div>
      )}
    </DragContext.Provider>
  );
}

export function DragTile({
  tile,
  children,
  className = "",
  disabled = false,
}: {
  tile: Tile;
  children?: ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  const context = useDrag();
  const suppressClick = useRef(false);
  const picked =
    context.selected?.value === tile.value &&
    context.selected?.kind === tile.kind &&
    context.selected?.source === tile.source;
  return (
    <button
      type="button"
      className={`drag-tile ${className} ${picked ? "tile-picked" : ""}`}
      disabled={disabled}
      aria-label={tile.label || tile.value}
      aria-pressed={picked}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        suppressClick.current = false;
        event.currentTarget.setPointerCapture(event.pointerId);
        context.start({ ...tile, preview: tile.preview || children || tile.value }, event.clientX, event.clientY);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId))
          context.move(event.clientX, event.clientY);
      }}
      onPointerUp={(event) => {
        suppressClick.current = context.finish(event.clientX, event.clientY);
        if (event.currentTarget.hasPointerCapture(event.pointerId))
          event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onPointerCancel={() => {
        suppressClick.current = true;
        context.cancel();
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (suppressClick.current && event.detail > 0) {
          suppressClick.current = false;
          return;
        }
        suppressClick.current = false;
        context.select(picked ? null : tile);
      }}
    >
      {children || tile.value}
    </button>
  );
}

export function DropSlot({
  target,
  label,
  children,
  className = "",
  disabled = false,
}: {
  target: string;
  label: string;
  children?: ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  const context = useDrag();
  return (
    <button
      type="button"
      data-drop-target={disabled ? undefined : target}
      disabled={disabled}
      className={`drop-slot ${className} ${context.drag?.target === target ? "drop-ready" : ""}`}
      aria-label={label}
      onClick={() => context.place(target)}
    >
      {children || "?"}
    </button>
  );
}

export function DigitSlot({
  label,
  value,
  onChange,
  allowed = "0123456789",
  disabled = false,
  className = "",
  children,
  onPasteDigits,
  onEnter,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  allowed?: string;
  disabled?: boolean;
  className?: string;
  children?: ReactNode;
  onPasteDigits?: (digits: string) => void;
  onEnter?: () => void;
}) {
  const change = onChange;
  const focus = (input: HTMLInputElement, delta: number) => {
    const inputs = Array.from(
      input
        .closest("[data-digit-group]")
        ?.querySelectorAll<HTMLInputElement>("input:not(:disabled)") || [],
    );
    inputs[inputs.indexOf(input) + delta]?.focus();
  };
  return (
    <div
      className={`drop-slot digit-holder ${className}`}
      onClick={(event) => {
        if (disabled) return;
        event.currentTarget.querySelector("input")?.focus();
      }}
    >
      {children}
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={1}
        autoComplete="off"
        spellCheck={false}
        aria-label={label}
        value={value}
        placeholder="?"
        disabled={disabled}
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => {
          const digit = event.currentTarget.value;
          if (digit === "" || (digit.length === 1 && allowed.includes(digit))) {
            change(digit);
            if (digit) focus(event.currentTarget, 1);
          }
        }}
        onKeyDown={(event) => {
          if (event.ctrlKey || event.metaKey || event.altKey) return;
          if (/^[0-9]$/.test(event.key)) {
            event.preventDefault();
            if (allowed.includes(event.key)) {
              change(event.key);
              focus(event.currentTarget, 1);
            }
          } else if (event.key === "Backspace") {
            event.preventDefault();
            change("");
            if (!value) focus(event.currentTarget, -1);
          } else if (event.key === "Delete") {
            event.preventDefault();
            change("");
          } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            focus(event.currentTarget, event.key === "ArrowLeft" ? -1 : 1);
          } else if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (event.key === "Enter") onEnter?.();
          } else if (event.key.length === 1) event.preventDefault();
        }}
        onPaste={(event) => {
          event.preventDefault();
          const text = event.clipboardData.getData("text").trim();
          if (
            !text ||
            Array.from(text).some((digit) => !allowed.includes(digit))
          )
            return;
          if (onPasteDigits) onPasteDigits(text);
          else {
            change(text[0]);
            focus(event.currentTarget, 1);
          }
        }}
      />
    </div>
  );
}

export function TileAnswer({
  count,
  palette,
  kind = "digit",
  label = "Your answer",
  action = "Check my answer",
  onAnswer,
  disabled = false,
}: {
  count: number;
  palette?: string[];
  kind?: string;
  label?: string;
  action?: string;
  onAnswer: (answer: string) => void;
  disabled?: boolean;
}) {
  const [slots, setSlots] = useState<string[]>(Array(count).fill(""));
  const values = palette || Array.from({ length: 10 }, (_, i) => String(i));
  const content = (
    <>
      <p className="answer-label">{label}</p>
      <div
        className={`answer-slots ${kind === "letter" ? "letter-answer" : ""}`}
        role="group"
        aria-label={label}
        data-digit-group
      >
        {slots.map((value, i) =>
          kind === "letter" ? (
            <DropSlot
              key={i}
              target={`answer:${i}`}
              label={`Answer space ${i + 1}, ${value || "empty"}`}
              disabled={disabled}
            >
              {value || "?"}
            </DropSlot>
          ) : (
            <DigitSlot
              key={i}
              label={`Answer digit ${i + 1}`}
              value={value}
              allowed={values.join("")}
              disabled={disabled}
              onChange={(digit) =>
                setSlots((current) =>
                  current.map((v, k) => (k === i ? digit : v)),
                )
              }
              onEnter={() => {
                if (slots.every(Boolean)) onAnswer(slots.join(""));
              }}
              onPasteDigits={(digits) => {
                setSlots((current) =>
                  current.map((v, k) =>
                    k >= i && k < i + digits.length ? digits[k - i] : v,
                  ),
                );
                const inputs = document.querySelectorAll<HTMLInputElement>(
                  ".answer-slots input",
                );
                inputs[Math.min(count - 1, i + digits.length)]?.focus();
              }}
            />
          ),
        )}
      </div>
      {kind === "letter" && <><p className="game-note">
        Drag letters into the spaces. You can also tap a tile, then tap its space.
      </p><div
        className={`tile-palette answer-tiles ${kind === "letter" ? "letter-palette" : ""}`}
        role="group"
        aria-label="Answer tiles"
      >
        {values.map((value) => (
          <DragTile
            key={value}
            tile={{
              value,
              kind,
              label: `Letter ${value}`,
            }}
            disabled={disabled}
          />
        ))}
      </div></>}
      <CheckAnswer
          disabled={disabled || slots.some((value) => !value)}
          onClick={() => onAnswer(slots.join(""))}
        >
          {action}
      </CheckAnswer>
    </>
  );
  return kind === "letter" ? <DragBoard onDrop={(tile, target) => {
    if (disabled || tile.kind !== kind || !target.startsWith("answer:")) return false;
    const i = Number(target.split(":")[1]);
    setSlots(current => current.map((value, k) => k === i ? tile.value : value));
    return true;
  }}>{content}</DragBoard> : content;
}
