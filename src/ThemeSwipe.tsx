import {useRef} from 'react';
import type {VisualIdentity} from './brand';
import {VISUAL_ORDER} from './brand';

/** Kaydırma eşiği (px). */
const THRESHOLD = 48;

export function nextVisual(current: VisualIdentity, dir: 'next' | 'prev'): VisualIdentity {
  const i = VISUAL_ORDER.indexOf(current);
  const n = VISUAL_ORDER.length;
  return VISUAL_ORDER[dir === 'next' ? (i + 1) % n : (i - 1 + n) % n];
}

/** Yatay kaydırmayı tema geçişine bağlar (opsiyonel; header toggle birincil). */
export function useThemeSwipe(onSwipe: (dir: 'next' | 'prev') => void) {
  const start = useRef<{x: number; y: number} | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => {
      const t = e.changedTouches[0];
      start.current = {x: t.clientX, y: t.clientY};
    },
    onTouchEnd: (e: React.TouchEvent) => {
      if (!start.current) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - start.current.x;
      const dy = t.clientY - start.current.y;
      start.current = null;
      if (Math.abs(dx) < THRESHOLD || Math.abs(dx) < Math.abs(dy)) return;
      onSwipe(dx < 0 ? 'next' : 'prev');
    },
  };
}
