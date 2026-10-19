import { Fragment, type ReactNode } from "react";
export const characters = [
  { id: "pochaco", name: "Pochaco" }, { id: "pengsa", name: "Pengsa" },
  { id: "upalupa", name: "Upalupa" }, { id: "bored", name: "Bored" },
  { id: "mini-koro", name: "Mini Koro" }, { id: "chipdora", name: "Chipdora" },
  { id: "pat-jju", name: "Pat Jju" }, { id: "singyangy", name: "SingYangy" },
  { id: "penguin", name: "Penguin" },
];
export const characterSrc = (index: number) => `/characters/${characters[((index % characters.length) + characters.length) % characters.length].id}.webp`;
export function Character({ index = 0, className = "", decorative = true }: { index?: number; className?: string; decorative?: boolean }) {
  const c = characters[((index % characters.length) + characters.length) % characters.length];
  return <span className={`character character-${c.id} ${className}`}><img src={characterSrc(index)} alt={decorative ? "" : c.name} draggable={false} decoding="async" /></span>;
}
export function SvgCharacter({ index = 0, x, y, size, angle = 0 }: { index?: number; x: number; y: number; size: number; angle?: number }) {
  return <image href={characterSrc(index)} x={x-size/2} y={y-size/2} width={size} height={size} preserveAspectRatio="xMidYMid meet" transform={angle ? `rotate(${angle} ${x} ${y})` : undefined} pointerEvents="none" aria-hidden="true" />;
}
// One consistent character for every repeated picture clue.
const symbols: Record<string, number> = { "●": 1, "★": 0, "△": 2, "□": 3, "◆": 3, "▲": 2, "◉": 5, "▣": 0, "☼": 2, "🐱": 7, "🐶": 0, "🐰": 4, "🦊": 5, "🐔": 1, "🌱": 2 };
export function PictureText({ text }: { text: string }) {
  return <>{Array.from(text).map((symbol, i) => symbols[symbol] !== undefined && !(symbol === "□" && !text.includes("+ □") && !text.includes("□ +")) ? <Character key={i} index={symbols[symbol]} className="picture-character" decorative={false} /> : <Fragment key={i}>{symbol}</Fragment>)}</>;
}
export function CharacterTile({ index, children }: { index: number; children?: ReactNode }) {
  return <span className="character-tile"><Character index={index} /><span className="character-tile-label">{children}</span></span>;
}
