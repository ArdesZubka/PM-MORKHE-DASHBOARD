import test from 'node:test';
import assert from 'node:assert/strict';
import { isTaskScheduleInvalid } from '../src/utils/taskSchedule';

test('rejects reversed dates even when neither time is filled', () => {
  assert.equal(isTaskScheduleInvalid({ startDate: '2026-07-10', deadline: '2026-07-09', startTime: '', deadlineTime: '' }), true);
});
test('compares times only for the same day', () => {
  assert.equal(isTaskScheduleInvalid({ startDate: '2026-07-09', deadline: '2026-07-09', startTime: '14:00', deadlineTime: '13:00' }), true);
  assert.equal(isTaskScheduleInvalid({ startDate: '2026-07-09', deadline: '2026-07-10', startTime: '14:00', deadlineTime: '13:00' }), false);
  assert.equal(isTaskScheduleInvalid({ startDate: '2026-07-09', deadline: '2026-07-09', startTime: '', deadlineTime: '' }), false);
});
