import { useState } from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

/**
 * Editorial horizontal bar chart matching the plum & coral heritage theme.
 */
export function GradientBarChart({
  data,
  title,
  badgeText,
  subtitle = 'Live platform intake across categories & towns',
  emptyText = 'No category intake data yet.',
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const reducedMotion = usePrefersReducedMotion();
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="h-full min-w-0 overflow-hidden bg-white border border-[#e3dae4] rounded-[20px] p-5 sm:p-6 shadow-[0_2px_12px_-6px_rgba(46,10,36,0.07)] flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-editorial font-bold text-[20px] sm:text-[22px] leading-tight text-[#2e0a24]">
            {title}
          </h2>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#6d5d6b] mt-1">
            {subtitle}
          </p>
        </div>
        {badgeText && (
          <span className="px-2.5 py-1 rounded-full bg-[#e3efe0] border border-[#c4dfc0] text-[#245320] text-[10.5px] font-bold whitespace-nowrap shrink-0">
            {badgeText}
          </span>
        )}
      </div>

      {/* Horizontal Bars List */}
      <div className="flex-1 flex flex-col justify-center space-y-2.5 min-w-0">
        {data.length === 0 ? (
          <p className="text-xs text-[#6e5d6c] py-6 text-center">{emptyText}</p>
        ) : (
          data.slice(0, 7).map((item, idx) => {
            const isActive = item.hasActivity !== false && item.value > 0;
            const widthPct = isActive ? Math.max(14, Math.round((item.value / maxVal) * 100)) : 2.5;
            const isHovered = hoverIdx === idx;
            const rawShortLabel =
              typeof item.shortValueLabel === 'string'
                ? item.shortValueLabel
                : `₹${Number(item.value || 0).toLocaleString('en-IN')}`;
            const showLabelInside = isActive && widthPct >= 26;

            return (
              <div
                key={item.label}
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
                onClick={() => setHoverIdx(isHovered ? null : idx)}
                className="relative grid grid-cols-[minmax(96px,138px)_minmax(0,1fr)] sm:grid-cols-[148px_minmax(0,1fr)] items-center gap-3 cursor-pointer group"
              >
                <span
                  title={item.label}
                  className="text-[12.5px] font-medium text-[#3b2938] truncate group-hover:text-[#2e0a24] transition-colors"
                >
                  {item.label}
                </span>

                <div className="relative h-6 flex items-center min-w-0">
                  {/* Subtle hairline guide */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-[#f0eaf1]"
                  />

                  <motion.div
                    initial={reducedMotion ? false : { scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{
                      duration: reducedMotion ? 0 : 0.38,
                      delay: reducedMotion ? 0 : Math.min(idx * 0.04, 0.2),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{
                      width: `${widthPct}%`,
                      minWidth: isActive ? '24px' : '11px',
                      transformOrigin: 'left',
                      background: isActive
                        ? isHovered
                          ? 'linear-gradient(90deg, #e55336 0%, #f06343 100%)'
                          : '#f06343'
                        : isHovered
                        ? '#b8adc9'
                        : '#cdc4dc',
                    }}
                    className="relative z-10 h-[20px] rounded-[5px] flex items-center justify-end pr-2.5 transition-colors"
                  >
                    {showLabelInside && (
                      <span className="text-[11px] font-bold text-white text-on-dark tabular-nums whitespace-nowrap">
                        {rawShortLabel}
                      </span>
                    )}
                  </motion.div>

                  {!showLabelInside && (
                    <span className="relative z-10 ml-2.5 text-[11px] font-bold text-[#3b2938] tabular-nums whitespace-nowrap">
                      {rawShortLabel}
                    </span>
                  )}

                  {/* Hover Tooltip */}
                  {isHovered && item.valueLabel && (
                    <div className="absolute right-0 -top-7 z-20 px-2 py-0.5 rounded-md bg-[#2e0a24] text-white text-on-dark text-[10px] font-semibold whitespace-nowrap shadow-md pointer-events-none">
                      {item.valueLabel}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

/**
 * Segmented plum & coral ring gauge matching the editorial reference card.
 */
export function AnimatedDonutRing({ title, percentage, subtitle, footerNote }) {
  const reducedMotion = usePrefersReducedMotion();
  const size = 152;
  const strokeWidth = 13;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percentage));

  // Create subtle segmented arcs (plum primary + coral accent arc matching the screenshot)
  const segments = 6;
  const gapPx = 4.5;
  const segLen = circumference / segments - gapPx;
  const coralStartAngle = -90;
  const coralArcLen = Math.max(0, Math.min(circumference * 0.16, (clamped / 100) * circumference * 0.22));
  const targetOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="h-full bg-white border border-[#e3dae4] rounded-[20px] p-5 sm:p-6 shadow-[0_2px_12px_-6px_rgba(46,10,36,0.07)] flex flex-col justify-between gap-4 relative overflow-hidden">
      {/* Subtle diagonal coral accent mark in top-right */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-5 right-5 w-[18px] h-[2px] rounded-full bg-[#f06343] -rotate-45"
      />

      <div className="w-full pr-6">
        <h2 className="font-editorial font-bold text-[20px] sm:text-[22px] leading-tight text-[#2e0a24]">
          {title}
        </h2>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-5 my-auto">
        <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="-rotate-90">
            {/* Base segmented track */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#efeaf1"
              strokeWidth={strokeWidth}
              strokeDasharray={`${segLen} ${gapPx}`}
            />

            {/* Animated plum progress arc */}
            <motion.circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#3d0e31"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              initial={reducedMotion ? false : { strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: targetOffset }}
              transition={{ duration: reducedMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
            />

            {/* Subtle white segment notch dividers */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#ffffff"
              strokeWidth={strokeWidth + 2}
              strokeDasharray={`${gapPx} ${segLen}`}
            />

            {/* Coral highlight arc slice */}
            {clamped > 0 && (
              <motion.circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke="#f06343"
                strokeWidth={strokeWidth}
                strokeDasharray={`${coralArcLen} ${circumference}`}
                transform={`rotate(${coralStartAngle + 90} ${size / 2} ${size / 2})`}
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: reducedMotion ? 0 : 0.4, delay: reducedMotion ? 0 : 0.2 }}
              />
            )}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
            <span className="font-editorial font-extrabold text-[34px] leading-none text-[#2e0a24] tabular-nums">
              {clamped}%
            </span>
            <span className="text-[11px] font-medium text-[#5f4d5c] mt-1">{subtitle}</span>
          </div>
        </div>

        {footerNote && (
          <div className="flex-1 min-w-0 sm:border-l sm:border-[#e7dfe8] sm:pl-4 text-center sm:text-left">
            <p className="font-editorial italic text-[13px] leading-[1.45] text-[#453142]">
              {footerNote}
            </p>
            <span
              aria-hidden="true"
              className="inline-block mt-3 w-7 h-[2px] rounded-full bg-[#f06343]"
            />
          </div>
        )}
      </div>
    </div>
  );
}
