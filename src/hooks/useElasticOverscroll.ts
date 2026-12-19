import { useEffect, RefObject } from 'react';

const MAX_PULL = 88;
const DAMPING = 0.42;

/**
 * Adds tactile rubber-band elastic overscroll resistance when pulling past the
 * top or bottom edge of a page, then springs smoothly back on release.
 * Works on touchscreens (mobile, tablet, APK) and wheel/trackpad (laptop).
 */
export function useElasticOverscroll(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let startY = 0;
    let startX = 0;
    let pulling = false;
    let pullOffset = 0;
    let wheelOffset = 0;
    let wheelResetTimer: number | null = null;

    const applyTransform = (offset: number, animate: boolean) => {
      el.style.transition = animate
        ? 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)'
        : 'none';
      el.style.transform = offset !== 0 ? `translate3d(0, ${offset.toFixed(1)}px, 0)` : '';
    };

    const damped = (raw: number) => {
      const sign = raw >= 0 ? 1 : -1;
      // Progressive rubber-band resistance curve
      const abs = Math.abs(raw);
      return sign * Math.min(MAX_PULL, (abs * DAMPING) / (1 + abs * 0.004));
    };

    const atTop = () => (window.scrollY || document.documentElement.scrollTop) <= 1;
    const atBottom = () =>
      (window.scrollY || document.documentElement.scrollTop) + window.innerHeight >=
      document.documentElement.scrollHeight - 2;

    const isLocked = () => document.body.style.overflow === 'hidden';

    const onTouchStart = (e: TouchEvent) => {
      if (isLocked() || e.touches.length !== 1) return;
      startY = e.touches[0].clientY;
      startX = e.touches[0].clientX;
      pulling = false;
      pullOffset = 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (isLocked() || e.touches.length !== 1) return;
      const dy = e.touches[0].clientY - startY;
      const dx = e.touches[0].clientX - startX;

      // Ignore horizontal swipes (e.g. swipe-to-delete on Transactions)
      if (!pulling && Math.abs(dx) > Math.abs(dy)) return;

      if (dy > 0 && atTop()) {
        pulling = true;
        pullOffset = damped(dy);
        applyTransform(pullOffset, false);
      } else if (dy < 0 && atBottom()) {
        pulling = true;
        pullOffset = damped(dy);
        applyTransform(pullOffset, false);
      } else if (pulling) {
        pulling = false;
        pullOffset = 0;
        applyTransform(0, true);
      }
    };

    const onTouchEnd = () => {
      if (!pulling && pullOffset === 0) return;
      pulling = false;
      pullOffset = 0;
      applyTransform(0, true);
    };

    const onWheel = (e: WheelEvent) => {
      if (isLocked() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;

      const scrollingUp = e.deltaY < 0;
      const scrollingDown = e.deltaY > 0;

      if ((scrollingUp && atTop()) || (scrollingDown && atBottom())) {
        wheelOffset = damped(wheelOffset - e.deltaY * 0.45);
        applyTransform(wheelOffset, false);

        if (wheelResetTimer !== null) window.clearTimeout(wheelResetTimer);
        wheelResetTimer = window.setTimeout(() => {
          wheelOffset = 0;
          applyTransform(0, true);
          wheelResetTimer = null;
        }, 120);
      } else if (wheelOffset !== 0) {
        wheelOffset = 0;
        applyTransform(0, true);
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      if (wheelResetTimer !== null) window.clearTimeout(wheelResetTimer);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('wheel', onWheel);
      el.style.transform = '';
      el.style.transition = '';
    };
  }, [ref]);
}
