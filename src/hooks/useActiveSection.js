import { useEffect, useState } from 'react';

export function useActiveSection(sectionIds) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)));

      const viewportProbe = scrollTop + window.innerHeight * 0.32;
      let currentIdx = 0;
      if (scrollTop + window.innerHeight >= doc.scrollHeight - 60) {
        currentIdx = Math.max(0, sectionIds.length - 1);
      } else {
        sectionIds.forEach((id, idx) => {
          const el = document.getElementById(id);
          if (el && el.offsetTop <= viewportProbe) {
            currentIdx = idx;
          }
        });
      }
      setActiveIndex(currentIdx);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [sectionIds]);

  return { activeIndex, scrollProgress };
}
