import { FaPlus, FaXmark } from 'react-icons/fa6'
import { WEEK_DAYS, TIME_OPTIONS, DEFAULT_RANGE, formatClock, isValidRange, toMinutes } from '../lib/schedule'

// Weekly teaching hours: switch a day on, then set one or more time ranges for it.
// value / onChange: [{ day, start, end }]
export default function WeeklyHoursEditor({ value = [], onChange }) {
  const rangesFor = (day) => value.filter((r) => r.day === day);
  const others = (day) => value.filter((r) => r.day !== day);

  const toggleDay = (day) => {
    if (rangesFor(day).length) {
      onChange(others(day));
      return;
    }
    // A newly switched-on day copies the hours of the last day that has some.
    const lastOn = [...WEEK_DAYS].reverse().find((d) => rangesFor(d.day).length);
    const template = lastOn ? rangesFor(lastOn.day) : [DEFAULT_RANGE];
    onChange([...value, ...template.map(({ start, end }) => ({ day, start, end }))]);
  };

  const updateRange = (day, index, key, time) => {
    const ranges = rangesFor(day).map((r, i) => (i === index ? { ...r, [key]: time } : r));
    onChange([...others(day), ...ranges]);
  };

  const addRange = (day) => {
    const ranges = rangesFor(day);
    const lastEnd = ranges.length ? toMinutes(ranges[ranges.length - 1].end) : toMinutes(DEFAULT_RANGE.start);
    const start = TIME_OPTIONS.find((t) => toMinutes(t) >= lastEnd + 60) || TIME_OPTIONS[TIME_OPTIONS.length - 3];
    const end = TIME_OPTIONS.find((t) => toMinutes(t) >= toMinutes(start) + 120) || TIME_OPTIONS[TIME_OPTIONS.length - 1];
    onChange([...value, { day, start, end }]);
  };

  const removeRange = (day, index) => {
    onChange([...others(day), ...rangesFor(day).filter((_, i) => i !== index)]);
  };

  return (
    <div className="weekly-hours-editor">
      {WEEK_DAYS.map(({ day, short, long }) => {
        const ranges = rangesFor(day);
        const on = ranges.length > 0;
        return (
          <div key={day} className={`wh-row ${on ? 'on' : ''}`}>
            <label className="wh-day">
              <input type="checkbox" checked={on} onChange={() => toggleDay(day)} aria-label={`Teach on ${long}`} />
              <span className="wh-switch" aria-hidden="true" />
              <span className="wh-day-name">{short}</span>
            </label>

            <div className="wh-ranges">
              {!on && <span className="wh-off">Not available</span>}
              {ranges.map((r, i) => (
                <div key={i} className="wh-range">
                  <select value={r.start} onChange={(e) => updateRange(day, i, 'start', e.target.value)} aria-label={`${long} start time`}>
                    {TIME_OPTIONS.map((t) => <option key={t} value={t}>{formatClock(t)}</option>)}
                  </select>
                  <span className="wh-sep">to</span>
                  <select value={r.end} onChange={(e) => updateRange(day, i, 'end', e.target.value)} aria-label={`${long} end time`}>
                    {TIME_OPTIONS.map((t) => <option key={t} value={t}>{formatClock(t)}</option>)}
                  </select>
                  <button type="button" className="wh-icon-btn" onClick={() => removeRange(day, i)} aria-label="Remove these hours">
                    <FaXmark size={13} />
                  </button>
                  {!isValidRange(r) && <span className="wh-error">End time must be after start time</span>}
                </div>
              ))}
              {on && (
                <button type="button" className="wh-add-btn" onClick={() => addRange(day)}>
                  <FaPlus size={10} /> Add hours
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
