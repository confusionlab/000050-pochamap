import { useEffect, useMemo, useState } from "react";
import { Character, PictureText } from "./Characters";
import { DailyDialog } from "./DailyDialog";
import { addDays, dailyPuzzle, dayIndex, dayKeyAt, formatDay, JOURNEY_START } from "./DailyPuzzles";
import { QUEUE_END, queuedPuzzles } from "./DailyPuzzleQueue";
import "./admin.css";

const firstMonth = JOURNEY_START.slice(0, 7);
const monthLabel = (month: string) => new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T12:00:00Z`));
function shiftMonth(month: string, amount: number) {
  const date = new Date(`${month}-01T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + amount);
  return date.toISOString().slice(0, 7);
}

export default function AdminPage() {
  const [today, setToday] = useState(dayKeyAt);
  const [month, setMonth] = useState(() => (dayKeyAt() < JOURNEY_START ? JOURNEY_START : dayKeyAt()).slice(0, 7));
  const [monthInput, setMonthInput] = useState(month);
  const chooseMonth = (value: string) => { setMonth(value); setMonthInput(value); };
  const [selected, setSelected] = useState<string | null>(null);
  const rows = useMemo(() => {
    const next = `${shiftMonth(month, 1)}-01`, dates = [];
    for (let key = `${month}-01`; key < next; key = addDays(key, 1)) {
      if (key >= JOURNEY_START) dates.push({ key, puzzle: dailyPuzzle(key) });
    }
    return dates;
  }, [month]);
  const preview = useMemo(() => selected ? dailyPuzzle(selected) : null, [selected]);
  useEffect(() => {
    const tick = () => setToday(dayKeyAt());
    const timer = window.setInterval(tick, 15_000);
    document.addEventListener("visibilitychange", tick);
    const robots = document.createElement("meta");
    robots.name = "robots"; robots.content = "noindex, nofollow";
    document.head.appendChild(robots);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", tick); robots.remove(); };
  }, []);
  return <div className="journey-page admin-page">
    <header className="admin-header">
      <a className="journey-brand" href="/" aria-label="Pochamap home"><img className="brand-icon" src="/icons/icon-192.png" width="48" height="48" alt="" /><span>pocha<span>map</span></span></a>
      <nav aria-label="Admin navigation"><a href="/">World map ↗</a><a href="/?view=lab">Puzzle library ↗</a></nav>
    </header>
    <main className="admin-main">
      <div className="admin-intro"><div><span className="eyebrow">ADMIN</span><h1>Puzzle schedule</h1><p>One puzzle a day, at 00:00 KST. Starting October 2, 2026.</p></div><Character index={0} /></div>
      <section className="admin-schedule" aria-labelledby="schedule-month">
        <div className="admin-toolbar">
          <div><h2 id="schedule-month">{monthLabel(month)}</h2><span>{rows.length} planned puzzles</span></div>
          <div className="admin-month-controls">
            <button className="secondary" aria-label="Previous month" disabled={month <= firstMonth} onClick={() => chooseMonth(shiftMonth(month, -1))}>←</button>
            <label><span className="admin-sr-only">Schedule month</span><input aria-label="Schedule month" type="month" min={firstMonth} value={monthInput} onChange={event => {
              const value = event.target.value;
              setMonthInput(value);
              if (/^\d{4}-(0[1-9]|1[0-2])$/.test(value) && value >= firstMonth) setMonth(value);
            }} onBlur={() => setMonthInput(month)} /></label>
            <button className="secondary" aria-label="Next month" onClick={() => chooseMonth(shiftMonth(month, 1))}>→</button>
          </div>
        </div>
        <div className="admin-table-scroll">
          <table className="admin-table">
            <caption className="admin-sr-only">Planned daily puzzles for {monthLabel(month)}. All unlock times are midnight KST.</caption>
            <thead><tr><th scope="col">Day / date</th><th scope="col">Puzzle</th><th scope="col">Round</th><th scope="col">Status</th><th scope="col"><span className="admin-sr-only">Preview</span></th></tr></thead>
            <tbody>{rows.map(({ key, puzzle }) => <tr key={key} data-date={key}>
              <th scope="row"><div className="admin-date"><span className="admin-day">{dayIndex(key) + 1}</span><span>{formatDay(key)}<small>00:00 KST</small></span></div></th>
              <td><div className="admin-puzzle-name"><Character index={puzzle.id - 1} /><strong>{puzzle.name}</strong></div></td>
              <td className="admin-round">{puzzle.visual.length ? puzzle.visual.map((line, i) => <div key={i}><PictureText text={line} /></div>) : puzzle.round?.gridInitial ? "4 × 4 number squares" : puzzle.round?.blockHeights ? "3D block stack" : puzzle.id === 26 ? "5L and 3L cups → 4L" : puzzle.id === 16 ? "Maze with keys & doors" : "Maze"}</td>
              <td><span className={`admin-status ${key === today ? "status-today" : key < today ? "status-released" : "status-upcoming"}`}>{key === today ? "Today" : key < today ? "Released" : "Upcoming"}</span></td>
              <td><button className="admin-preview" aria-label={`Preview Day ${dayIndex(key) + 1}, ${puzzle.name}, ${formatDay(key, true)}`} onClick={() => setSelected(key)}>Preview ↗</button></td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>
      <p className="admin-note">{queuedPuzzles.length} daily puzzles saved through {formatDay(QUEUE_END, true)}. {queuedPuzzles.filter(puzzle => puzzle.round!.dateKey > today).length} upcoming puzzles in the saved queue. Browse any month to preview its rounds; dates after the saved queue are generated automatically. Previews don’t earn stars or unlock days on the map.</p>
    </main>
    {preview && <DailyDialog key={selected} puzzle={preview} preview onClose={() => setSelected(null)} onComplete={() => {}} />}
  </div>;
}
