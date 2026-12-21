import { useRef } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

/**
 * Subtle magnetic hover CTA on fine-pointer desktop devices;
 * zero movement on touch or when reduced motion is preferred.
 */
export function MagneticButton({ children, className = '', strength = 0.22, as: Component = 'button', ...props }) {
  const ref = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  const handleMove = (e) => {
    const el = ref.current;
    if (!el || reducedMotion || window.matchMedia('(pointer: coarse)').matches) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    el.style.transition = 'transform 0.08s linear';
    el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
  };

  const handleLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transition = 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)';
    el.style.transform = 'translate3d(0px, 0px, 0)';
  };

  return (
    <Component
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={className}
      {...props}
    >
      {children}
    </Component>
  );
}
