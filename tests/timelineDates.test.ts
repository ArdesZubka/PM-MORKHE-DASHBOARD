import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTimelineDates, extendTimelineRange, getTimelineBar, getTimelineRange, timelineDay } from '../src/utils/timelineDates';

const today = '2026-07-06';

test('December task extends the entire axis beyond a project ending in July', () => {
  const axis = buildTimelineDates(['2026-06-15', '2026-07-20', '2026-12-02', '2026-12-26'], today);
  assert.equal(axis.dayColumns[0].dateStr, '2026-06-01');
  assert.equal(axis.dayColumns.at(-1)?.dateStr, '2026-12-31');
  assert.equal(axis.months.at(-1)?.label, 'Desember 2026');
  assert.equal(axis.months.reduce((sum, month) => sum + month.days, 0), axis.dayColumns.length);
  const bar = getTimelineBar('2026-12-02', '2026-12-26', axis.startDay, axis.endDay, 32)!;
  assert.equal(axis.dayColumns[bar.left / 32].dateStr, '2026-12-02');
  assert.equal(axis.dayColumns[(bar.left + bar.width) / 32 - 1].dateStr, '2026-12-26');
  assert.equal(bar.width, 25 * 32);
  assert.ok(bar.left + bar.width <= axis.dayColumns.length * 32);
  assert.equal(axis.dayColumns[axis.todayIndex].dateStr, today);
});

test('dates before June, across years and leap day have matching day and month columns', () => {
  const axis = buildTimelineDates(['2024-02-29', '2027-01-02'], today);
  assert.equal(axis.months[0].label, 'Februari 2024');
  assert.equal(axis.months[0].days, 29);
  assert.equal(axis.months.at(-1)?.label, 'Januari 2027');
  axis.dayColumns.forEach((column, index) => assert.equal(timelineDay(column.dateStr), axis.startDay + index));
});

test('missing and invalid dates do not create phantom bars or invalid columns', () => {
  const axis = buildTimelineDates(['', '2026-02-30', undefined, 'invalid'], today);
  assert.equal(axis.dayColumns.length, 31);
  assert.equal(getTimelineBar('', '', axis.startDay, axis.endDay, 32), null);
  assert.equal(getTimelineBar('bad', 'bad', axis.startDay, axis.endDay, 32), null);
  assert.equal(getTimelineBar('2026-07-15', '2026-07-10', axis.startDay, axis.endDay, 32), null);
  assert.equal(getTimelineBar('', '2026-07-06', axis.startDay, axis.endDay, 32)?.width, 32);
});

test('bars crossing the bounds are clipped without spilling beyond the axis', () => {
  const axis = buildTimelineDates([], today);
  const bar = getTimelineBar('2026-06-25', '2026-08-10', axis.startDay, axis.endDay, 32)!;
  assert.deepEqual(bar, { left: 0, width: 31 * 32 });
  assert.equal(getTimelineBar('2026-12-02', '2026-12-26', axis.startDay, axis.endDay, 32), null);
});

test('scroll range repeatedly expands in both directions without requiring new tasks', () => {
  const dates = ['2026-06-15', '2026-07-20'];
  let range = getTimelineRange(dates, today);
  for (let i = 0; i < 5; i++) {
    range = extendTimelineRange(range, 'before');
    range = extendTimelineRange(range, 'after');
  }
  const axis = buildTimelineDates(dates, today, range);
  assert.equal(axis.dayColumns[0].dateStr, '2025-03-01');
  assert.equal(axis.dayColumns.at(-1)?.dateStr, '2027-10-31');
  assert.equal(axis.dayColumns[axis.todayIndex].dateStr, today);
  assert.equal(axis.months.reduce((sum, month) => sum + month.days, 0), axis.dayColumns.length);
});

test('prepending across leap February preserves the visible date and its pixel position', () => {
  const before = getTimelineRange([], '2024-03-15');
  const after = extendTimelineRange(before, 'before', 1);
  const oldOffset = 7 * 32;
  const newOffset = oldOffset + (before.startDay - after.startDay) * 32;
  const oldAxis = buildTimelineDates([], '2024-03-15', before);
  const newAxis = buildTimelineDates([], '2024-03-15', after);
  assert.equal(newAxis.months[0].days, 29);
  assert.equal(oldAxis.dayColumns[oldOffset / 32].dateStr, newAxis.dayColumns[newOffset / 32].dateStr);
  const oldBar = getTimelineBar('2024-03-15', '2024-03-20', before.startDay, before.endDay, 32)!;
  const newBar = getTimelineBar('2024-03-15', '2024-03-20', after.startDay, after.endDay, 32)!;
  assert.equal(oldBar.left - oldOffset, newBar.left - newOffset);
});

test('new task dates still expand an already scrolled axis beyond its previous end', () => {
  const extended = extendTimelineRange(getTimelineRange([], today), 'after');
  const axis = buildTimelineDates(['2028-12-26'], today, extended);
  assert.equal(axis.dayColumns.at(-1)?.dateStr, '2028-12-31');
  assert.equal(axis.dayColumns[axis.todayIndex].dateStr, today);
});
