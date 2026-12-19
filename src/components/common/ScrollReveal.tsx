import React, { useEffect, useRef, useState } from 'react';

export type ScrollStyle = 'zoom-out' | 'mask-reveal' | 'zoom-mask';

interface ScrollRevealProps {
  children: React.ReactNode;
  variant?: ScrollStyle;
  className?: string;
  delayMs?: number;
}

/**
 * Continuous scroll-driven reveal animation driven by viewport scroll position.
 * Works identically on desktop, mobile, tablet, and Capacitor APK WebViews.
 * - zoom-out: smoothly scales from 1.07 -> 1.0 as you scroll toward the card
 * - mask-reveal: wipes upward smoothly via clip-path as you scroll into view
 * - zoom-mask: combines both zoom-out and mask-reveal
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  variant = 'zoom-out',
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let rafId: number | null = null;

    const update = () => {
      rafId = null;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;

      // Progress goes 0 (below viewport) -> 1 (settled comfortably in viewport)
      const startY = vh * 1.02;
      const endY = vh * 0.62;
      const raw = (startY - rect.top) / (startY - endY);
      const p = Math.max(0, Math.min(1, raw));
      // Smooth cubic ease-out
      const eased = 1 - Math.pow(1 - p, 3);

      const opacity = 0.25 + eased * 0.75;

      if (variant === 'zoom-out') {
        const scale = 1.07 - eased * 0.07;
        const translateY = (1 - eased) * 18;
        el.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.clipPath = '';
      } else if (variant === 'mask-reveal') {
        const insetBottom = (1 - eased) * 20;
        const translateY = (1 - eased) * 16;
        el.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0)`;
        el.style.clipPath = insetBottom > 0.2 ? `inset(0 0 ${insetBottom.toFixed(1)}% 0 round 18px)` : '';
        el.style.opacity = opacity.toFixed(3);
      } else {
        // zoom-mask
        const scale = 1.06 - eased * 0.06;
        const insetBottom = (1 - eased) * 16;
        const translateY = (1 - eased) * 14;
        el.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        el.style.clipPath = insetBottom > 0.2 ? `inset(0 0 ${insetBottom.toFixed(1)}% 0 round 18px)` : '';
        el.style.opacity = opacity.toFixed(3);
      }
    };

    const scheduleUpdate = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [variant]);

  return (
    <div
      ref={ref}
      className={`will-change-transform ${className}`}
    >
      {children}
    </div>
  );
};

interface ScrollCountUpProps {
  value: number;
  formatter: (val: number) => string;
  duration?: number;
  className?: string;
}

/**
 * Counts up a numeric value smoothly when scrolled into view,
 * and smoothly transitions whenever the value changes thereafter.
 */
export const ScrollCountUp: React.FC<ScrollCountUpProps> = ({
  value,
  formatter,
  duration = 550,
  className = '',
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [displayValue, setDisplayValue] = useState(0);
  const [inView, setInView] = useState(false);
  const currentRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setInView(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;

    const startVal = currentRef.current;
    const delta = value - startVal;
    if (delta === 0) {
      setDisplayValue(value);
      return;
    }

    const startTime = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = startVal + delta * eased;

      if (progress < 1) {
        currentRef.current = next;
        setDisplayValue(next);
        rafRef.current = requestAnimationFrame(tick);
      } else {
        currentRef.current = value;
        setDisplayValue(value);
        rafRef.current = null;
      }
    };

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [inView, value, duration]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {formatter(displayValue)}
    </span>
  );
};
