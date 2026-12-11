import type { Project, Task, User } from '../types';
import { STATUS_LABELS } from './activityLogger';
import { isTaskAssignedToUser } from './taskUtils';

export type TaskListStatusFilter = 'all' | 'active' | Task['status'];
export type TaskListSort = 'status' | 'deadline' | 'priority' | 'title';

export interface TaskListFilters {
  query: string;
  status: TaskListStatusFilter;
  assigneeId: string;
  sortBy: TaskListSort;
  groupByProject: boolean;
  collapsedProjectIds: string[];
}

export const DEFAULT_TASK_LIST_FILTERS: TaskListFilters = {
  query: '',
  status: 'all',
  assigneeId: 'all',
  sortBy: 'status',
  groupByProject: true,
  collapsedProjectIds: [],
};

export const TASK_STATUS_ORDER = Object.keys(STATUS_LABELS) as Task['status'][];

const PRIORITY_ORDER: Record<Task['priority'], number> = {
  '': 4,
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

export function getTaskListProjects(projects: Project[], user: User): Project[] {
  return user.role === 'PM' ? projects : projects.filter(project => project.memberIds?.includes(user.id));
}

/** Apply permission and project membership before any presentation filters. */
export function getTaskListAccessibleTasks(tasks: Task[], visibleProjects: Project[], user: User): Task[] {
  const projectIds = new Set(visibleProjects.map(project => project.id));
  return tasks.filter(task => projectIds.has(task.projectId) && (user.role === 'PM' || isTaskAssignedToUser(task, user.id)));
}

const getDeadlineKey = (task: Task) => task.deadline
  ? `${task.deadline.slice(0, 10)}T${task.deadlineTime || '23:59'}`
  : '9999-12-31T23:59';

/** Return a sorted copy, keeping the underlying Kanban task order intact. */
export function filterAndSortTaskList(tasks: Task[], filters: TaskListFilters): Task[] {
  const query = filters.query.trim().toLocaleLowerCase('id-ID');
  const filtered = tasks.filter(task => {
    if (query && !`${task.title} ${task.code}`.toLocaleLowerCase('id-ID').includes(query)) return false;
    if (filters.status === 'active') {
      if (task.status === 'done' || task.status === 'canceled_on_hold') return false;
    } else if (filters.status !== 'all' && task.status !== filters.status) return false;
    return filters.assigneeId === 'all' || isTaskAssignedToUser(task, filters.assigneeId);
  });

  return filtered.sort((left, right) => {
    switch (filters.sortBy) {
      case 'deadline':
        return getDeadlineKey(left).localeCompare(getDeadlineKey(right));
      case 'priority':
        return PRIORITY_ORDER[left.priority] - PRIORITY_ORDER[right.priority];
      case 'title':
        return left.title.localeCompare(right.title, 'id-ID');
      default:
        return TASK_STATUS_ORDER.indexOf(left.status) - TASK_STATUS_ORDER.indexOf(right.status);
    }
  });
}
