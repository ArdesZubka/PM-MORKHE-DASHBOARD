import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import NotificationItem from '../src/components/NotificationItem';
import type { Notification } from '../src/types';

const notification: Notification = {
  id: 'project-notification', title: 'Proyek Baru', message: 'Proyek berhasil dibuat',
  type: 'system', projectId: 'PRJ-5', timestamp: '2026-12-12T15:00:00Z', isRead: false
};

for (const compact of [true, false]) {
  test(`system project notification exposes its action in ${compact ? 'popover' : 'archive'}`, () => {
    const calls: string[] = [];
    const element = NotificationItem({
      notification, compact,
      onMarkAsRead: id => calls.push(`read:${id}`),
      onOpenProject: id => calls.push(`project:${id}`),
      onCloseParent: () => calls.push('close')
    });
    assert.match(renderToStaticMarkup(element), /Lihat Proyek/);
    function findAction(node: React.ReactNode): React.ReactElement<any> | undefined {
      if (!React.isValidElement(node)) return;
      const props = node.props as { children?: React.ReactNode };
      if (node.type === 'button' && React.Children.toArray(props.children).includes('Lihat Proyek ')) return node;
      for (const child of React.Children.toArray(props.children)) {
        const found = findAction(child);
        if (found) return found;
      }
    }
    const action = findAction(element);
    assert.ok(action, 'project action belongs in the rendered action row');
    action.props.onClick();
    assert.deepEqual(calls, ['read:project-notification', 'project:PRJ-5', 'close']);
  });
}
