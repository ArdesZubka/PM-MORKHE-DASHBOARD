import { useRef, type PointerEvent } from 'react';

const DRAG_THRESHOLD = 4;
const INTERACTIVE_TARGET = 'a, button, input, select, textarea, label, [contenteditable], [role="button"], [draggable="true"], [data-no-drag-scroll]';

export function useHorizontalDragScroll() {
  const drag = useRef<{ pointerId: number; lastX: number; active: boolean } | null>(null);

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return;
    const container = event.currentTarget;
    drag.current = null;
    delete container.dataset.dragScrolling;
    if (container.hasPointerCapture(event.pointerId)) {
      container.releasePointerCapture(event.pointerId);
    }
  };

  return {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      const container = event.currentTarget;
      if (event.pointerType !== 'mouse' || event.button !== 0 || drag.current) return;
      if (container.scrollWidth <= container.clientWidth) return;
      if (event.target instanceof Element && event.target.closest(INTERACTIVE_TARGET)) return;

      const bounds = container.getBoundingClientRect();
      if (event.clientY >= bounds.top + container.clientTop + container.clientHeight) return;

      event.preventDefault();
      container.setPointerCapture(event.pointerId);
      drag.current = { pointerId: event.pointerId, lastX: event.clientX, active: false };
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      const current = drag.current;
      if (!current || current.pointerId !== event.pointerId) return;
      if (!(event.buttons & 1)) {
        endDrag(event);
        return;
      }

      const distance = current.lastX - event.clientX;
      if (!current.active && Math.abs(distance) < DRAG_THRESHOLD) return;

      const container = event.currentTarget;
      if (!current.active) {
        current.active = true;
        container.dataset.dragScrolling = 'true';
      }

      // Use the current scroll position so prepending dates during a drag stays seamless.
      current.lastX = event.clientX;
      container.scrollBy({ left: distance, behavior: 'instant' });
    },
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
    onLostPointerCapture: endDrag,
  };
}
