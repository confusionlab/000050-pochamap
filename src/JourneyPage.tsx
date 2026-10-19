import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Character } from "./Characters";
import { DailyDialog } from "./DailyDialog";
import { addDays, cleanProgress, dailyPuzzle, dayIndex, dayKeyAt, formatDay, JOURNEY_START, nextUnlockAt, PROGRESS_KEY } from "./DailyPuzzles";
import "./journey.css";

const yFor = (index: number) => 174 + index * 132;
const xFor = (index: number) => 50 + Math.sin(index * Math.PI / 4) * 16;
function Lock() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3M6 10h12v10H6z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="12" cy="15" r="1.3" fill="currentColor" /></svg>; }
function Check() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>; }
function readProgress(today: string) {
  try { return cleanProgress(JSON.parse(localStorage.getItem(PROGRESS_KEY) || "null"), today); }
  catch { return []; }
}

export default function JourneyPage() {
  const [now, setNow] = useState(Date.now), today = dayKeyAt(now), todayIndex = Math.max(0, dayIndex(today));
  const beforeLaunch = today < JOURNEY_START;
  const [completed, setCompleted] = useState(() => readProgress(today)), [selected, setSelected] = useState<string | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const currentPuzzle = useMemo(() => selected && selected >= JOURNEY_START && selected <= today ? dailyPuzzle(selected) : null, [selected, today]);
  const days = useMemo(() => Array.from({ length: todayIndex + 8 }, (_, index) => ({ index, key: addDays(JOURNEY_START, index) })), [todayIndex]);
  const height = yFor(days.length - 1) + 220;
  const solved = new Set(completed);
  useLayoutEffect(() => {
    const element = viewport.current;
    if (element) element.scrollTo({ top: yFor(todayIndex) - element.clientHeight * 0.43, behavior: "instant" });
  }, [todayIndex]);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 15_000);
    const midnight = window.setTimeout(tick, Math.max(0, nextUnlockAt(today) - Date.now()) + 1);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(timer); clearTimeout(midnight); document.removeEventListener("visibilitychange", tick); };
  }, [today]);
  useEffect(() => {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify({ version: 1, completed })); } catch { /* Playing still works if browser storage is unavailable. */ }
  }, [completed]);
  useEffect(() => {
    const synchronize = (event: StorageEvent) => {
      if (event.key !== PROGRESS_KEY) return;
      const next = readProgress(today);
      setCompleted(current => current.join() === next.join() ? current : next);
    };
    window.addEventListener("storage", synchronize);
    return () => window.removeEventListener("storage", synchronize);
  }, [today]);
  const openDay = (key: string) => {
    // Recheck the calendar here too: an old open tab cannot unlock a future day.
    if (key >= JOURNEY_START && key <= dayKeyAt()) setSelected(key);
  };
  const path = days.map(({ index }, i) => {
    const x = xFor(index) * 6, y = yFor(index);
    if (!i) return `M${x} ${y}`;
    const last = days[i - 1].index, previousY = yFor(last), middleY = (previousY + y) / 2;
    return `C${xFor(last) * 6} ${middleY},${x} ${middleY},${x} ${y}`;
  }).join(" ");
  return <div className="journey-page">
    <header className="journey-header">
      <a className="journey-brand" href="/" aria-label="Pochamap home"><img className="brand-icon" src="/icons/icon-192.png" width="48" height="48" alt="" /><span>pocha<span>map</span></span></a>
      <div className="journey-stats"><span className="star-count" aria-label={`${completed.length} stars collected`}><img src="/world/star-reward.webp" alt="" />{completed.length}</span></div>
    </header>
    <main className="journey-layout">
      <section className="world-shell" aria-label="Daily puzzle world map">
        {beforeLaunch && <div className="launch-notice" role="status"><Character index={0} /><span>First puzzle<br /><strong>Oct 2 · 00:00 KST</strong></span></div>}
        <div className="world-scroll" ref={viewport} tabIndex={0} aria-label="Scroll up for earlier puzzles, down for upcoming days">
          <div className="world-canvas" style={{ height }}>
            <div className="world-land" aria-hidden="true" />
            <svg className="world-trail" width="100%" height={height} viewBox={`0 0 600 ${height}`} preserveAspectRatio="none" aria-hidden="true"><path d={path} fill="none" stroke="#e8dcd5" strokeWidth="18" strokeLinecap="round" /><path d={path} fill="none" stroke="#fffcf4" strokeWidth="12" strokeLinecap="round" /><path d={path} fill="none" stroke="#ccbeb2" strokeWidth="2" strokeDasharray="2 12" strokeLinecap="round" /></svg>
            {days.map(({ index, key }) => {
              const isToday = key === today, locked = key > today, done = solved.has(key), state = locked ? "locked" : done ? "complete" : isToday ? "today" : "available";
              return <div key={key} className={`day-stop stop-${state} ${isToday ? "is-today" : ""}`} data-date={key} data-state={state} style={{ left: `${xFor(index)}%`, top: yFor(index) }}>
                {isToday && <><span className="today-flag">{done ? "STAR COLLECTED" : "YOU’RE HERE!"}</span><span className={`map-pochaco ${xFor(index) > 50 ? "companion-left" : "companion-right"}`}><Character index={0} /><span>♡</span></span></>}
                <button className="day-circle" disabled={locked} aria-label={`${formatDay(key, true)} · Day ${index + 1}${locked ? ", locked" : done ? ", completed, play again" : isToday ? ", today’s puzzle" : ", play puzzle"}`} onClick={() => openDay(key)}>{locked ? <Lock /> : done ? <Check /> : <span>{index + 1}</span>}</button>
                <span className="day-date">{isToday ? "Today" : key === addDays(today, 1) ? "Tomorrow" : formatDay(key)}</span>
                {isToday && <button className="map-play" onClick={() => openDay(key)}>{done ? "Play again" : "Play today"} ↗</button>}
              </div>;
            })}
            <div className="more-adventures" style={{ top: height - 105 }}><span>✦</span> A new little adventure every day <span>✦</span></div>
          </div>
        </div>
      </section>
    </main>
    {currentPuzzle && selected && selected <= today && <DailyDialog key={selected} puzzle={currentPuzzle} onClose={() => setSelected(null)} onComplete={date => {
      if (date < JOURNEY_START || date > dayKeyAt()) return;
      setCompleted(current => current.includes(date) ? current : [...current, date].sort());
    }} />}
  </div>;
}
