// Demo scheduling: a tutor sets weekly teaching hours once; students pick a real date and
// start time from the next few days. Times are the browser's local time (the site serves India).
//
// tutor.weeklyHours = [{ day: 1, start: '16:00', end: '19:00' }, ...]   day: 0 = Sunday ... 6 = Saturday
// Older profiles only have tutor.availableSlots = ['Mon 4:00 PM', ...]; those are read as
// one demo-length window each until the tutor saves their hours.

export const WEEK_DAYS = [
  { day: 1, short: 'Mon', long: 'Monday' },
  { day: 2, short: 'Tue', long: 'Tuesday' },
  { day: 3, short: 'Wed', long: 'Wednesday' },
  { day: 4, short: 'Thu', long: 'Thursday' },
  { day: 5, short: 'Fri', long: 'Friday' },
  { day: 6, short: 'Sat', long: 'Saturday' },
  { day: 0, short: 'Sun', long: 'Sunday' },
];

const DAY_BY_SHORT = Object.fromEntries(WEEK_DAYS.map((d) => [d.short.toLowerCase(), d.day]));

export const DEFAULT_RANGE = { start: '16:00', end: '19:00' };
export const BOOKING_WINDOW_DAYS = 14; // how far ahead students can book
export const MIN_NOTICE_HOURS = 3;     // the tutor needs time to accept

const pad = (n) => String(n).padStart(2, '0');
export const toMinutes = (hhmm) => {
  const [h, m] = (hhmm || '').split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : NaN;
};
const fromMinutes = (mins) => `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;

// '16:30' -> '4:30 PM'
export function formatClock(hhmm) {
  const mins = toMinutes(hhmm);
  if (Number.isNaN(mins)) return hhmm;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
}

// Every 30 minutes from 6:00 AM to 11:00 PM, for the hours editor.
export const TIME_OPTIONS = Array.from({ length: 35 }, (_, i) => fromMinutes(360 + i * 30));

export function demoMinutes(tutor) {
  const n = parseInt(tutor?.demoDuration, 10);
  return n > 0 ? n : 45;
}

// Parses a legacy 'Mon 4:00 PM' slot.
function parseLegacySlot(text, duration) {
  const m = /^\s*(mon|tue|wed|thu|fri|sat|sun)\w*\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)\s*$/i.exec(text || '');
  if (!m) return null;
  let h = Number(m[2]) % 12;
  if (m[4].toLowerCase() === 'pm') h += 12;
  const start = h * 60 + Number(m[3] || 0);
  return { day: DAY_BY_SHORT[m[1].toLowerCase()], start: fromMinutes(start), end: fromMinutes(start + duration) };
}

export function isValidRange(r) {
  const s = toMinutes(r.start);
  const e = toMinutes(r.end);
  return !Number.isNaN(s) && !Number.isNaN(e) && e > s;
}

// Sorted, valid ranges only: what gets saved.
export function cleanWeeklyHours(list = []) {
  return list
    .filter((r) => Number.isInteger(r.day) && r.day >= 0 && r.day <= 6 && isValidRange(r))
    .map(({ day, start, end }) => ({ day, start, end }))
    .sort((a, b) => (a.day === b.day ? toMinutes(a.start) - toMinutes(b.start) : ((a.day + 6) % 7) - ((b.day + 6) % 7)));
}

// The tutor's weekly hours, falling back to their legacy slots.
export function getWeeklyHours(tutor) {
  if (Array.isArray(tutor?.weeklyHours)) return cleanWeeklyHours(tutor.weeklyHours);
  const duration = demoMinutes(tutor);
  return cleanWeeklyHours((tutor?.availableSlots || []).map((s) => parseLegacySlot(s, duration)).filter(Boolean));
}

// Grouped for display: [{ days: 'Mon, Wed', range: '4:00 PM - 7:00 PM' }]
export function summarizeHours(hours) {
  const byDay = new Map();
  for (const r of hours) {
    const label = `${formatClock(r.start)} - ${formatClock(r.end)}`;
    byDay.set(r.day, [...(byDay.get(r.day) || []), label]);
  }
  const groups = new Map();
  for (const { day, short } of WEEK_DAYS) {
    if (!byDay.has(day)) continue;
    const range = byDay.get(day).join(', ');
    groups.set(range, [...(groups.get(range) || []), short]);
  }
  return [...groups].map(([range, days]) => ({ days: days.join(', '), range }));
}

// '2026-12-22T1600': unique per tutor and start time (also the slot-hold document id suffix).
export function slotKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}`;
}

export function dateKey(date) {
  return slotKey(date).slice(0, 10);
}

// 'Mon, 22 Dec · 4:00 PM'
export function formatSlot(date) {
  const day = date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const time = date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
  return `${day} · ${time}`;
}

// Bookable days, each with its open start times. Start times are spaced one demo apart inside
// each range; times overlapping a held booking or inside the notice period are left out.
export function openSlotsByDay(tutor, holds = [], { days = BOOKING_WINDOW_DAYS, now = new Date() } = {}) {
  const hours = getWeeklyHours(tutor);
  const duration = demoMinutes(tutor);
  const earliest = now.getTime() + MIN_NOTICE_HOURS * 3600 * 1000;
  const busy = holds
    .map((h) => {
      const start = typeof h.start?.toDate === 'function' ? h.start.toDate() : new Date(h.start);
      return [start.getTime(), start.getTime() + (h.durationMins || duration) * 60000];
    })
    .filter(([s]) => !Number.isNaN(s));

  const result = [];
  for (let i = 0; i < days; i += 1) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const slots = [];
    for (const r of hours.filter((h) => h.day === date.getDay())) {
      const end = toMinutes(r.end);
      for (let m = toMinutes(r.start); m + duration <= end; m += duration) {
        const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), Math.floor(m / 60), m % 60);
        const s = start.getTime();
        const e = s + duration * 60000;
        if (s < earliest || busy.some(([bs, be]) => s < be && e > bs)) continue;
        const key = slotKey(start);
        if (!slots.some((x) => x.key === key)) slots.push({ key, start, label: formatClock(fromMinutes(m)) });
      }
    }
    slots.sort((a, b) => a.start - b.start);
    if (slots.length) result.push({ key: dateKey(date), date, slots });
  }
  return result;
}
