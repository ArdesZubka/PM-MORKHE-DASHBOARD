import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Project, Task, User } from '../src/types';
import { DEFAULT_TASK_LIST_FILTERS, filterAndSortTaskList, getTaskListAccessibleTasks, getTaskListProjects, type TaskListFilters } from '../src/utils/taskListUtils';

const user = (id: string, role: User['role'] = 'Staff'): User => ({
  id, role, name: id, email: '', avatar: '', position: '', overloadLimit: 3,
});
const project = (id: string, memberIds: string[]): Project => ({
  id, memberIds, code: id, name: id, description: '', status: 'Ongoing', client: '',
  managerId: 'pm', startDate: '2026-07-06', endDate: '2026-07-30', progress: 0,
});
const task = (id: string, overrides: Partial<Task> = {}): Task => ({
  id, code: `TSK-${id}`, title: `Tugas ${id}`, description: '', projectId: 'p1',
  status: 'todo', priority: 'Medium', assigneeId: 'staff', assigneeIds: ['staff'],
  startDate: '2026-07-06', deadline: '2026-07-13', subtasks: [], ...overrides,
});
const ids = (tasks: Task[]) => tasks.map(item => item.id);
const filter = (tasks: Task[], overrides: Partial<TaskListFilters>) => filterAndSortTaskList(tasks, { ...DEFAULT_TASK_LIST_FILTERS, ...overrides });

test('PM sees all existing projects, staff sees only assigned tasks in accessible projects', () => {
  const projects = [project('p1', ['staff', 'other']), project('p2', ['other'])];
  const tasks = [
    task('own'),
    task('shared', { assigneeId: 'other', assigneeIds: ['other', 'staff'] }),
    task('legacy', { assigneeIds: [] }),
    task('other', { assigneeId: 'other', assigneeIds: ['other'] }),
    task('inaccessible', { projectId: 'p2' }),
    task('orphan', { projectId: 'deleted' }),
  ];
  const pm = user('pm', 'PM');
  const staff = user('staff');
  assert.deepEqual(ids(getTaskListAccessibleTasks(tasks, getTaskListProjects(projects, pm), pm)), ['own', 'shared', 'legacy', 'other', 'inaccessible']);
  assert.deepEqual(ids(getTaskListAccessibleTasks(tasks, getTaskListProjects(projects, staff), staff)), ['own', 'shared', 'legacy']);
  const newStaff = user('new');
  assert.deepEqual(getTaskListAccessibleTasks(tasks, getTaskListProjects(projects, newStaff), newStaff), []);
});

test('search and member filters combine with status; active excludes completed and canceled tasks', () => {
  const tasks = [
    task('a', { title: 'Desain UI', status: 'in_progress', assigneeIds: ['other', 'staff'] }),
    task('b', { title: 'Desain Logo', status: 'done' }),
    task('c', { title: 'Desain Poster', status: 'canceled_on_hold' }),
    task('d', { title: 'Desain Website', status: 'review', assigneeId: 'other', assigneeIds: ['other'] }),
    task('e', { title: 'Review brief', status: 'review' }),
  ];
  assert.deepEqual(ids(filter(tasks, { query: '  DESAIN ', status: 'active', assigneeId: 'staff' })), ['a']);
  assert.deepEqual(ids(filter(tasks, { query: 'tsk-b', status: 'done' })), ['b']);
  assert.deepEqual(ids(filter(tasks, { status: 'active' })), ['a', 'd', 'e']);
});

test('deadline order respects hours, dates without a time, and missing deadlines', () => {
  const tasks = [
    task('none', { deadline: '' }),
    task('late', { deadline: '2026-07-13', deadlineTime: '17:00' }),
    task('no-time', { deadline: '2026-07-13' }),
    task('early', { deadline: '2026-07-13', deadlineTime: '08:00' }),
    task('tomorrow', { deadline: '2026-07-14', deadlineTime: '07:00' }),
  ];
  assert.deepEqual(ids(filter(tasks, { sortBy: 'deadline' })), ['early', 'late', 'no-time', 'tomorrow', 'none']);
  assert.deepEqual(ids(tasks), ['none', 'late', 'no-time', 'early', 'tomorrow']);
});

test('default status order follows the five Kanban lanes and priority uses critical first', () => {
  const tasks = [
    task('canceled', { status: 'canceled_on_hold', priority: 'Low' }),
    task('done', { status: 'done', priority: 'Medium' }),
    task('review', { status: 'review', priority: 'Critical' }),
    task('started', { status: 'in_progress', priority: 'High' }),
    task('todo', { status: 'todo', priority: 'Low' }),
  ];
  assert.deepEqual(ids(filter(tasks, {})), ['todo', 'started', 'review', 'done', 'canceled']);
  assert.deepEqual(ids(filter(tasks, { sortBy: 'priority' })), ['review', 'started', 'done', 'canceled', 'todo']);
});
