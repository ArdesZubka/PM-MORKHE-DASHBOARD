import { MONTHS_FULL_ID } from './dateFormat';

const DAY_MS = 86400000;

// Use calendar days in UTC so browser timezone and daylight saving cannot shift columns.
export function timelineDay(value?: string): number | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const timestamp = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(timestamp)) return null;
  return new Date(timestamp).toISOString().slice(0, 10) === value ? timestamp / DAY_MS : null;
}

export interface TimelineRange {
  startDay: number;
  endDay: number;
}

export function extendTimelineRange(range: TimelineRange, direction: 'before' | 'after', months = 3): TimelineRange {
  const edge = new Date((direction === 'before' ? range.startDay : range.endDay) * DAY_MS);
  return direction === 'before'
    ? { ...range, startDay: Date.UTC(edge.getUTCFullYear(), edge.getUTCMonth() - months, 1) / DAY_MS }
    : { ...range, endDay: Date.UTC(edge.getUTCFullYear(), edge.getUTCMonth() + months + 1, 0) / DAY_MS };
}

export function getTimelineRange(dates: (string | undefined)[], today: string): TimelineRange {
  const todayDay = timelineDay(today)!;
  let first = todayDay;
  let last = todayDay;
  for (const value of dates) {
    const day = timelineDay(value);
    if (day !== null) {
      first = Math.min(first, day);
      last = Math.max(last, day);
    }
  }
  const firstDate = new Date(first * DAY_MS);
  const lastDate = new Date(last * DAY_MS);
  const startDay = Date.UTC(firstDate.getUTCFullYear(), firstDate.getUTCMonth(), 1) / DAY_MS;
  const endDay = Date.UTC(lastDate.getUTCFullYear(), lastDate.getUTCMonth() + 1, 0) / DAY_MS;
  return { startDay, endDay };
}

export function buildTimelineDates(dates: (string | undefined)[], today: string, visibleRange?: TimelineRange) {
  const todayDay = timelineDay(today)!;
  const dataRange = getTimelineRange(dates, today);
  const startDay = Math.min(dataRange.startDay, visibleRange?.startDay ?? dataRange.startDay);
  const endDay = Math.max(dataRange.endDay, visibleRange?.endDay ?? dataRange.endDay);
  const months: { key: string; label: string; days: number }[] = [];
  const dayColumns = Array.from({ length: endDay - startDay + 1 }, (_, index) => {
    const date = new Date((startDay + index) * DAY_MS);
    const dateStr = date.toISOString().slice(0, 10);
    const key = dateStr.slice(0, 7);
    if (months.at(-1)?.key !== key) {
      months.push({ key, label: `${MONTHS_FULL_ID[date.getUTCMonth()]} ${date.getUTCFullYear()}`, days: 0 });
    }
    months.at(-1)!.days++;
    return {
      index,
      dayNum: date.getUTCDate(),
      dateStr,
      isWeekend: date.getUTCDay() === 0 || date.getUTCDay() === 6,
      isEndOfWeek: date.getUTCDay() === 0,
      isToday: startDay + index === todayDay
    };
  });
  return { startDay, endDay, dayColumns, months, todayIndex: todayDay - startDay };
}

export function getTimelineBar(start: string, end: string, startDay: number, endDay: number, dayWidth: number) {
  const first = timelineDay(start) ?? timelineDay(end);
  const last = timelineDay(end) ?? first;
  if (first === null || last === null || last < first || last < startDay || first > endDay) return null;
  const visibleStart = Math.max(first, startDay);
  const visibleEnd = Math.min(last, endDay);
  return { left: (visibleStart - startDay) * dayWidth, width: (visibleEnd - visibleStart + 1) * dayWidth };
}
