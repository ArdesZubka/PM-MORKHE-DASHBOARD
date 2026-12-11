import { useLayoutEffect, useState } from 'react';
import { TaskAttachment } from '../types';

type Draft = {
  attachments: TaskAttachment[];
  original?: { attachments: TaskAttachment[] };
};
export type DraftStatus = 'saved' | 'session' | null;

const draftPrefix = 'morkhe_create_draft:';
const sessionDrafts = new Map<string, Draft>();

export function creationDraftKey(type: 'project' | 'task', userId: string, projectId?: string) {
  return projectId ? `${draftPrefix}${type}:${userId}:${projectId}` : `${draftPrefix}${type}:${userId}`;
}

export function taskEditDraftKey(userId: string, taskId: string) {
  return `${draftPrefix}task-edit:${userId}:${taskId}`;
}

export function readTaskCreationDraft(userId: string, projectId?: string) {
  return readCreationDraft<Draft & { title?: string }>(creationDraftKey('task', userId, projectId));
}

export function readCreationDraft<T extends Draft>(key: string): T | null {
  const sessionDraft = sessionDrafts.get(key);
  if (sessionDraft) return sessionDraft as T;
  try {
    const stored = localStorage.getItem(key);
    const draft = stored ? JSON.parse(stored) : null;
    return draft && Array.isArray(draft.attachments) ? draft : null;
  } catch {
    return null;
  }
}

export function clearCreationDraft(key: string) {
  sessionDrafts.delete(key);
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage may be disabled by the browser.
  }
}

export function clearAllCreationDrafts() {
  sessionDrafts.clear();
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(draftPrefix)) localStorage.removeItem(key);
    }
  } catch {
    // Session drafts were already cleared.
  }
}

export function useCreationDraft<T extends Draft>(
  key: string,
  defaults: T | null,
  fields: T
) {
  const [draftStatus, setDraftStatus] = useState<DraftStatus>(null);
  const serialized = defaults ? JSON.stringify(fields) : null;
  const hasDraft = serialized !== null && serialized !== JSON.stringify(defaults);

  // Persist in the same render cycle so immediately clicking the sidebar keeps the last change.
  useLayoutEffect(() => {
    if (serialized === null) return;
    if (!hasDraft) {
      clearCreationDraft(key);
      setDraftStatus(null);
      return;
    }

    const draft: T = JSON.parse(serialized);
    sessionDrafts.set(key, draft);
    try {
      // Newly added object URLs expire on reload. Keep existing attachment records so
      // reloading an edit draft does not turn those attachments into pending deletions.
      localStorage.setItem(key, JSON.stringify({
        ...draft,
        attachments: draft.attachments.filter(attachment =>
          !attachment.url?.startsWith('blob:') || draft.original?.attachments.some(original => original.id === attachment.id)
        )
      }));
      setDraftStatus('saved');
    } catch {
      setDraftStatus('session');
    }
  }, [key, hasDraft, serialized]);

  return { draftStatus, hasDraft };
}
