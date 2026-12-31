/**
 * Multi-layered rolling wave section divider matching the Sahyadri design system.
 * Uses 3 stacked translucent/solid SVG wave paths to seamlessly cut one section into the next.
 */
const COLOR_MAP = {
  blush: {
    back: 'rgba(239, 234, 240, 0.38)',
    mid: 'rgba(239, 234, 240, 0.68)',
    front: '#efeaf0',
  },
  cream: {
    back: 'rgba(247, 244, 247, 0.38)',
    mid: 'rgba(247, 244, 247, 0.68)',
    front: '#f7f4f7',
  },
  white: {
    back: 'rgba(255, 255, 255, 0.35)',
    mid: 'rgba(255, 255, 255, 0.65)',
    front: '#ffffff',
  },
  plum: {
    back: 'rgba(61, 14, 49, 0.32)',
    mid: 'rgba(61, 14, 49, 0.65)',
    front: '#3d0e31',
  },
};

export function WaveDivider({ to = 'blush', variant = 'forward', className = '' }) {
  const colors = COLOR_MAP[to] || COLOR_MAP.blush;

  return (
    <div
      className={`relative w-full overflow-hidden leading-none pointer-events-none select-none z-10 -mb-px ${className}`}
      aria-hidden="true"
    >
      <svg
        className="relative block w-full h-[34px] sm:h-[52px] md:h-[68px] lg:h-[88px]"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
      >
        {variant === 'forward' ? (
          <>
            {/* Deep back wave */}
            <path
              d="M0,28 C180,82 360,10 540,50 C720,90 900,22 1080,64 C1260,106 1380,38 1440,52 L1440,120 L0,120 Z"
              fill={colors.back}
            />
            {/* Middle rolling wave */}
            <path
              d="M0,52 C220,108 440,30 660,74 C880,118 1100,46 1280,80 C1360,94 1410,66 1440,60 L1440,120 L0,120 Z"
              fill={colors.mid}
            />
            {/* Front sea wave */}
            <path
              d="M0,74 C140,116 290,56 450,92 C620,126 790,64 950,98 C1120,132 1290,76 1440,90 L1440,120 L0,120 Z"
              fill={colors.front}
            />
          </>
        ) : (
          <>
            {/* Reverse back wave */}
            <path
              d="M0,52 C60,38 180,106 360,64 C540,22 720,90 900,50 C1080,10 1260,82 1440,28 L1440,120 L0,120 Z"
              fill={colors.back}
            />
            {/* Reverse middle wave */}
            <path
              d="M0,60 C30,66 80,94 160,80 C340,46 560,118 780,74 C1000,30 1220,108 1440,52 L1440,120 L0,120 Z"
              fill={colors.mid}
            />
            {/* Reverse front wave */}
            <path
              d="M0,90 C150,76 320,132 490,98 C650,64 820,126 990,92 C1150,56 1300,116 1440,74 L1440,120 L0,120 Z"
              fill={colors.front}
            />
          </>
        )}
      </svg>
    </div>
  );
}
