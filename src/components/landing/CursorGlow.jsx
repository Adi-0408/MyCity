import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

export function CursorGlow() {
  const glowRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const el = glowRef.current;
    if (!el) return;

    let rafId = null;
    let targetX = -400;
    let targetY = -400;

    const onMove = (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          el.style.transform = `translate3d(${targetX - 180}px, ${targetY - 180}px, 0)`;
          rafId = null;
        });
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <div
      ref={glowRef}
      aria-hidden="true"
      className="hidden md:block fixed top-0 left-0 w-[360px] h-[360px] rounded-full pointer-events-none z-10 opacity-45 will-change-transform"
      style={{
        transform: 'translate3d(-400px, -400px, 0)',
        background: 'radial-gradient(circle, rgba(245, 158, 11, 0.16) 0%, rgba(16, 185, 129, 0.06) 45%, transparent 72%)',
      }}
    />
  );
}
