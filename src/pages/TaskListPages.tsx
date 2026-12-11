/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Briefcase, Calendar, ChevronDown, ChevronRight, FolderOpen, Info, List, Lock, MoreHorizontal, Plus, Trash2 } from 'lucide-react';
import type { Project, Task, User } from '../types';
import { STATUS_LABELS } from '../utils/activityLogger';
import { getStatusColor } from '../utils/statusColors';
import { formatDate } from '../utils/dateFormat';
import { getTaskAssigneeIds } from '../utils/taskUtils';
import {
  getTaskListAccessibleTasks,
  getTaskListProjects,
  type TaskListFilters,
} from '../utils/taskListUtils';
import { clearCreationDraft, taskEditDraftKey } from '../utils/creationDraft';
import EmptyState from '../components/EmptyState';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import assetProyek from '../../assets/assetProyek.png';
import assetKanban from '../../assets/assetKanban.png';

interface TaskListPagesProps {
  currentUser: User;
  users: User[];
  projects: Project[];
  tasks: Task[];
  filters: TaskListFilters;
  onFiltersChange: (changes: Partial<TaskListFilters>) => void;
  onOpenTaskDetail: (task: Task) => void;
  onOpenAddTaskModal: (initialStatus?: Task['status'], targetProjectId?: string) => void;
  onDeleteTask: (taskId: string) => void;
  setCurrentPage: (page: string) => void;
}

const priorityBadge: Record<Task['priority'], { label: string; classes: string }> = {
  '': { label: '—', classes: 'text-gray-400 border-transparent' },
  Critical: { label: 'Kritis', classes: 'bg-red-50 text-red-700 border-red-100' },
  High: { label: 'Tinggi', classes: 'bg-amber-50 text-amber-700 border-amber-100' },
  Medium: { label: 'Menengah', classes: 'bg-blue-50 text-blue-700 border-blue-100' },
  Low: { label: 'Rendah', classes: 'bg-gray-100 text-gray-600 border-gray-200' },
};

function Assignees({ task, users }: { task: Task; users: User[] }) {
  const members = getTaskAssigneeIds(task)
    .map(id => users.find(user => user.id === id))
    .filter((user): user is User => Boolean(user));

  if (!members.length) return <span className="text-xs text-gray-500">Belum ditugaskan</span>;

  const names = members.map(member => member.name).join(', ');
  const shortName = members[0].name.split(' ')[0];
  return (
    <div className="flex min-w-0 items-center gap-1.5" title={names} aria-label={names}>
      <div className="flex shrink-0 -space-x-2" aria-hidden="true">
        {members.slice(0, 2).map(member => (
          member.avatar ? (
            <img key={member.id} src={member.avatar} alt="" className="h-6 w-6 rounded-full border border-white object-cover" referrerPolicy="no-referrer" />
          ) : (
            <span key={member.id} className="flex h-6 w-6 items-center justify-center rounded-full border border-white bg-gray-200 text-[10px] font-bold text-gray-700">
              {member.name.charAt(0)}
            </span>
          )
        ))}
      </div>
      <span className="truncate text-xs font-medium text-gray-700">
        {shortName}{members.length > 1 ? ` +${members.length - 1}` : ''}
      </span>
    </div>
  );
}

export default function TaskListPages({
  currentUser,
  users,
  projects,
  tasks,
  filters,
  onFiltersChange,
  onOpenTaskDetail,
  onOpenAddTaskModal,
  onDeleteTask,
  setCurrentPage,
}: TaskListPagesProps) {
  const isPM = currentUser.role === 'PM';
  const visibleProjects = getTaskListProjects(projects, currentUser);
  const hasAccessibleProject = visibleProjects.length > 0;
  const [requestedProjectId, setRequestedProjectId] = useState(() => new URLSearchParams(window.location.search).get('project_id') || 'all');
  const selectedProjectId = visibleProjects.some(project => project.id === requestedProjectId) ? requestedProjectId : 'all';
  const [showInfoTooltip, setShowInfoTooltip] = useState(false);
  const [actions, setActions] = useState<{ taskId: string; left: number; top: number } | null>(null);
  const actionMenuRef = useRef<HTMLDivElement>(null);
  const actionTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [deleteTaskId, setDeleteTaskId] = useState<string | null>(null);

  const accessibleTasks = getTaskListAccessibleTasks(tasks, visibleProjects, currentUser);
  const projectTasks = selectedProjectId === 'all'
    ? accessibleTasks
    : accessibleTasks.filter(task => task.projectId === selectedProjectId);
  const filteredTasks = projectTasks;
  const completedCount = filteredTasks.filter(task => task.status === 'done').length;
  const grouped = selectedProjectId === 'all';
  const showProjectOnRow = selectedProjectId === 'all' && !grouped;

  // Avoid stale or unauthorized project/assignee selections after switching persona or deleting a project.
  useEffect(() => {
    if (selectedProjectId !== requestedProjectId) {
      setRequestedProjectId(selectedProjectId);
      const url = new URL(window.location.href);
      url.searchParams.delete('project_id');
      window.history.replaceState({}, '', url);
    }
  }, [requestedProjectId, selectedProjectId]);


  useEffect(() => {
    if (!actions) return;
    const close = () => setActions(null);
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!actionMenuRef.current?.contains(target) && !actionTriggerRef.current?.contains(target)) close();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();
        actionTriggerRef.current?.focus();
      }
    };
    actionMenuRef.current?.querySelector('button')?.focus({ preventScroll: true });
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [actions]);

  const handleProjectChange = (projectId: string) => {
    setRequestedProjectId(projectId);
    const url = new URL(window.location.href);
    if (projectId === 'all') url.searchParams.delete('project_id');
    else url.searchParams.set('project_id', projectId);
    window.history.replaceState({}, '', url);
    onFiltersChange({ assigneeId: 'all' });
  };

  const openAddTask = () => onOpenAddTaskModal('todo', selectedProjectId === 'all' ? undefined : selectedProjectId);
  const canDelete = (task: Task) => isPM || (task.assignedBy || 'USR01') === currentUser.id;
  const openActions = (event: React.MouseEvent<HTMLButtonElement>, task: Task) => {
    event.stopPropagation();
    if (actions?.taskId === task.id) {
      setActions(null);
      return;
    }
    actionTriggerRef.current = event.currentTarget;
    const rect = event.currentTarget.getBoundingClientRect();
    const menuWidth = 192;
    const menuHeight = canDelete(task) ? 86 : 46;
    setActions({
      taskId: task.id,
      left: Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)),
      top: rect.bottom + 4 + menuHeight > window.innerHeight ? Math.max(8, rect.top - menuHeight - 4) : rect.bottom + 4,
    });
  };

  const renderTaskRow = (task: Task) => {
    const statusColor = getStatusColor(task.status);
    const subtasks = task.subtasks || [];
    const completedSubtasks = subtasks.filter(subtask => subtask.isCompleted).length;
    const priority = priorityBadge[task.priority] || priorityBadge.Medium;
    const project = visibleProjects.find(candidate => candidate.id === task.projectId);


    return (
      <tr key={task.id} data-task-id={task.id} onClick={() => onOpenTaskDetail(task)} className="cursor-pointer border-b border-gray-100 transition-colors hover:bg-gray-50/80">
        <td className="px-3 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="min-w-0 flex-1 space-y-1">
              <button
                type="button"
                title={task.title}
                onClick={event => {
                  event.stopPropagation();
                  onOpenTaskDetail(task);
                }}
                className="block max-w-full rounded-sm text-left text-sm font-bold leading-snug text-gray-900 hover:text-morkhe-purple cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-morkhe-purple"
              >
                <span className="line-clamp-2 break-words">{task.title}</span>
              </button>
              {(subtasks.length > 0 || showProjectOnRow) && (
                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-gray-500">
                  {showProjectOnRow && project && (
                    <span className="max-w-full truncate" title={`${project.code}: ${project.name}`}>
                      {project.code ? `${project.code}: ` : ''}{project.name}
                    </span>
                  )}
                  {subtasks.length > 0 && <span className="whitespace-nowrap">Subtugas ({completedSubtasks}/{subtasks.length})</span>}
                </div>
              )}
            </div>
          </div>
        </td>
        <td className="px-2 py-3">
          <span className="inline-block rounded-lg px-2.5 py-1.5 text-[11px] font-bold uppercase leading-tight" style={{ backgroundColor: statusColor.bg, color: statusColor.text }}>
            {STATUS_LABELS[task.status]}
          </span>
        </td>
        <td className="px-3 py-3"><Assignees task={task} users={users} /></td>
        <td className="px-3 py-3">
          {task.deadline ? (
            <div className="flex items-start gap-1.5 whitespace-nowrap text-xs font-medium text-gray-700">
              <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-400" aria-hidden="true" />
              <div>
                <div>{formatDate(task.deadline)}</div>
                {task.deadlineTime && <div className="mt-0.5 text-[11px] font-normal text-gray-500">{task.deadlineTime} WIB</div>}
              </div>
            </div>
          ) : <span className="text-xs text-gray-400">—</span>}
        </td>
        <td className="px-2 py-3">
          <span className={`inline-flex whitespace-nowrap rounded border px-2 py-0.5 text-[11px] font-bold uppercase ${priority.classes}`}>
            {priority.label}
          </span>
        </td>
        <td className="px-2 py-3 text-center">
          <button
            type="button"
            aria-label={`Tindakan tugas: ${task.title}`}
            title="Tindakan tugas"
            aria-expanded={actions?.taskId === task.id}
            onClick={event => openActions(event, task)}
            className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-200/70 hover:text-gray-900 cursor-pointer focus-visible:outline-2 focus-visible:outline-morkhe-purple"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>
        </td>
      </tr>
    );
  };

  const actionTask = actions && filteredTasks.find(task => task.id === actions.taskId);
  const deleteTask = deleteTaskId && accessibleTasks.find(task => task.id === deleteTaskId);

  return (
    <div className="min-w-0 space-y-6" id="task-list-view">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-gray-950">
            <List className="h-5 w-5 shrink-0 text-black" /> Daftar Tugas Agensi
          </h1>
          <div className="group relative inline-flex shrink-0 items-center">
            <button type="button" onClick={() => setShowInfoTooltip(previous => !previous)} aria-label="Informasi Halaman" aria-expanded={showInfoTooltip} className="flex items-center justify-center rounded-full p-1 text-morkhe-purple transition-colors hover:bg-purple-50 cursor-pointer">
              <Info className="h-4 w-4 stroke-[2.2]" />
            </button>
            <div className={`pointer-events-none absolute left-0 top-full z-50 mt-1.5 w-72 rounded-xl border border-gray-800 bg-gray-900/95 p-3 text-[11px] font-medium leading-relaxed text-white shadow-xl transition-all group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 ${showInfoTooltip ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0'}`}>
              Klik nama tugas untuk melihat detail, ubah status melalui dropdown, atau centang untuk menandai tugas selesai. Gunakan filter untuk menemukan tugas yang dibutuhkan.
            </div>
          </div>
        </div>
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-3">
          <div className="relative flex min-w-0 max-w-full items-center gap-2 rounded-full border border-gray-900 bg-gray-50 px-3.5 py-1.5 transition-colors hover:bg-gray-100/80">
            <Briefcase className="h-3.5 w-3.5 shrink-0 text-gray-500" aria-hidden="true" />
            <label htmlFor="list-project-filter" className="shrink-0 text-[11px] font-bold text-gray-500">Proyek:</label>
            <div className="relative flex min-w-0 items-center pr-4">
              <select id="list-project-filter" value={selectedProjectId} disabled={!hasAccessibleProject} onChange={event => handleProjectChange(event.target.value)} className="max-w-[420px] min-w-0 appearance-none truncate border-none bg-transparent pr-1.5 text-xs font-bold text-gray-900 cursor-pointer focus:outline-none disabled:cursor-not-allowed disabled:text-gray-400">
                <option value="all">Semua Proyek</option>
                {visibleProjects.map(project => <option key={project.id} value={project.id}>{project.code ? `${project.code}: ${project.name}` : project.name}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-0 h-3 w-3 text-morkhe-purple stroke-[3]" aria-hidden="true" />
            </div>
          </div>
          <button
            type="button"
            id="list-btn-add-task-trigger"
            disabled={!hasAccessibleProject}
            title={hasAccessibleProject ? 'Tambah Tugas Baru' : 'Buat atau tunggu proyek tersedia dulu'}
            onClick={openAddTask}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-morkhe-purple bg-morkhe-purple px-4 py-2 text-xs font-bold text-morkhe-white shadow-sm transition-all hover:bg-morkhe-purple-dark cursor-pointer disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-400 disabled:shadow-none"
          >
            {hasAccessibleProject ? <Plus className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
            <span>Tambah Tugas</span>
          </button>
        </div>
      </div>

      <section className="min-w-0 rounded-xl border border-gray-200 bg-white shadow-2xs" aria-label="Daftar tugas">
        {!hasAccessibleProject ? (
          <div className="border-t border-gray-100 px-4 py-8">
            <EmptyState imageSrc={assetProyek} imageAlt="Ilustrasi Belum Ada Proyek" headline={isPM ? 'Belum Ada Proyek' : 'Belum Ada Proyek yang Ditugaskan'} subtext={isPM ? 'Tugas harus dikaitkan ke sebuah proyek. Buat proyek pertama, baru tugas bisa ditambahkan.' : 'Tugas baru bisa ditambahkan setelah kamu ditugaskan ke sebuah proyek oleh Project Manager.'} ctaLabel={isPM ? '+ Buat Proyek' : undefined} onCtaClick={isPM ? () => setCurrentPage('P12') : undefined} />
          </div>
        ) : projectTasks.length === 0 ? (
          <div className="border-t border-gray-100 px-4 py-8">
            <EmptyState imageSrc={assetKanban} headline="Belum Ada Tugas" subtext="Belum ada tugas pada proyek yang dipilih. Tambahkan tugas untuk mulai mengelola pekerjaan." ctaLabel="+ Tambah Tugas" onCtaClick={openAddTask} />
          </div>
        ) : (
          <div className="overflow-x-auto px-3 pt-4 sm:px-4" tabIndex={0} role="region" aria-label="Tabel tugas, dapat digulir horizontal">
            <table className="w-full min-w-[800px] table-fixed border-collapse text-left" aria-label="Daftar tugas agensi">
              <colgroup>
                <col />
                <col className="w-[170px]" />
                <col className="w-[124px] xl:w-[142px]" />
                <col className="w-[132px] xl:w-[142px]" />
                <col className="w-[96px] xl:w-[100px]" />
                <col className="w-[40px]" />
              </colgroup>
              <thead className="border-b border-gray-200 text-xs font-semibold text-gray-500">
                <tr>
                  <th scope="col" className="pb-3 pl-3 pr-3">Nama Tugas</th>
                  <th scope="col" className="px-2 pb-3">Status</th>
                  <th scope="col" className="px-3 pb-3">Anggota</th>
                  <th scope="col" className="px-3 pb-3">Tenggat Waktu</th>
                  <th scope="col" className="px-2 pb-3">Prioritas</th>
                  <th scope="col" className="px-2 pb-3 text-center"><span className="sr-only">Tindakan</span><MoreHorizontal className="mx-auto h-4 w-4" aria-hidden="true" /></th>
                </tr>
              </thead>
              <tbody>
                {grouped ? visibleProjects.map(project => {
                  const groupTasks = filteredTasks.filter(task => task.projectId === project.id);
                  if (!groupTasks.length) return null;
                  const isCollapsed = filters.collapsedProjectIds.includes(project.id);
                  const groupCompleted = groupTasks.filter(task => task.status === 'done').length;
                  return (
                    <React.Fragment key={project.id}>
                      <tr className="border-b border-gray-100 bg-gray-50">
                        <td colSpan={6} className="p-0">
                          <button type="button" aria-expanded={!isCollapsed} onClick={() => onFiltersChange({ collapsedProjectIds: isCollapsed ? filters.collapsedProjectIds.filter(id => id !== project.id) : [...filters.collapsedProjectIds, project.id] })} className="flex w-full items-center gap-2.5 px-3 py-3 text-left cursor-pointer hover:bg-gray-100/80 focus-visible:outline-2 focus-visible:outline-morkhe-purple">
                            {isCollapsed ? <ChevronRight className="h-4 w-4 shrink-0 text-gray-600" /> : <ChevronDown className="h-4 w-4 shrink-0 text-gray-600" />}
                            <FolderOpen className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
                            <span className="min-w-0 truncate text-xs font-bold text-gray-900" title={`${project.code}: ${project.name}`}>{project.code ? `${project.code}: ` : ''}{project.name}</span>
                            <span className="shrink-0 text-[11px] font-medium text-gray-500">{groupTasks.length} tugas · {groupCompleted} selesai</span>
                          </button>
                        </td>
                      </tr>
                      {!isCollapsed && groupTasks.map(renderTaskRow)}
                    </React.Fragment>
                  );
                }) : filteredTasks.map(renderTaskRow)}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs font-medium text-gray-500 sm:px-5">
          <span role="status">{filteredTasks.length} tugas · {completedCount} selesai</span>
        </div>
      </section>

      {actions && actionTask && createPortal(
        <div ref={actionMenuRef} role="group" aria-label={`Tindakan ${actionTask.title}`} className="fixed z-50 w-48 space-y-0.5 rounded-xl border border-gray-200 bg-white p-1.5 text-gray-800 shadow-lg" style={{ left: actions.left, top: actions.top }}>
          <button type="button" onClick={() => { setActions(null); onOpenTaskDetail(actionTask); }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold hover:bg-gray-100 cursor-pointer"><List className="h-4 w-4 text-gray-500" /> Lihat Detail Tugas</button>
          {canDelete(actionTask) && <button type="button" onClick={() => { setActions(null); setDeleteTaskId(actionTask.id); }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"><Trash2 className="h-4 w-4" /> Hapus Tugas</button>}
        </div>,
        document.body,
      )}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTask)}
        title="Hapus Tugas Kreatif?"
        message={`Anda yakin ingin menghapus tugas "${deleteTask ? deleteTask.title : ''}"? Tindakan ini tidak dapat dibatalkan.`}
        onCancel={() => setDeleteTaskId(null)}
        onConfirm={() => {
          if (deleteTask && canDelete(deleteTask)) {
            clearCreationDraft(taskEditDraftKey(currentUser.id, deleteTask.id));
            onDeleteTask(deleteTask.id);
          }
          setDeleteTaskId(null);
        }}
      />
    </div>
  );
}
