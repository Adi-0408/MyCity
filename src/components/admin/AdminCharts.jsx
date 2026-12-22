import { useState } from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

/**
 * Snappy animated vertical gradient bar chart with per-bar aligned tooltips.
 */
export function GradientBarChart({ data, title, badgeText }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const reducedMotion = usePrefersReducedMotion();
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const hasRealData = data.some((d) => d.value > 0 && d.hasActivity !== false);
  const peakIdx = hasRealData ? data.findIndex((d) => d.value === maxVal) : -1;
  const minTrackWidth = Math.max(420, data.length * 60);

  return (
    <div className="h-full min-w-0 overflow-hidden glass-card rounded-[20px] sm:rounded-[22px] p-4 sm:p-6 flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <h2 className="font-heading font-bold text-base sm:text-lg text-white">{title}</h2>
          <p className="text-xs text-slate-400 mt-0.5">Live platform intake across categories &amp; towns</p>
        </div>
        {badgeText && (
          <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-semibold whitespace-nowrap shrink-0">
            {badgeText}
          </span>
        )}
      </div>

      {/* Bars Canvas (stays contained inside card, horizontally scrollable when many categories) */}
      <div className="w-full min-w-0 overflow-x-auto thin-scroll pb-1">
        <div className="space-y-3 px-2" style={{ minWidth: `${minTrackWidth}px` }}>
          <div className="relative h-48 sm:h-52 flex items-end justify-between gap-2 sm:gap-3 pt-9 pb-1 border-b border-white/10">
            {/* Horizontal subtle grid lines */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-9 bottom-1 flex flex-col justify-between pointer-events-none"
            >
              {[0, 1, 2, 3].map((line) => (
                <div key={line} className="w-full border-t border-dashed border-white/[0.06]" />
              ))}
            </div>

            {data.map((item, idx) => {
              const isActive = item.hasActivity !== false && item.value > 0;
              const heightPct = isActive ? Math.max(18, Math.round((item.value / maxVal) * 100)) : 14;
              const isPeak = idx === peakIdx;
              const isHovered = hoverIdx === idx;
              const tooltipAlignClass =
                idx === 0 ? 'self-start' : idx === data.length - 1 ? 'self-end' : 'self-center';
              return (
                <div
                  key={item.label}
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                  onClick={() => setHoverIdx(isHovered ? null : idx)}
                  className="relative flex-1 min-w-[44px] h-full flex flex-col items-center justify-end group cursor-pointer"
                >
                  {/* Bar + label anchored directly on top of the bar */}
                  <div className="w-full flex flex-col items-center justify-end" style={{ height: `${heightPct}%` }}>
                    {(isHovered || isPeak) && (
                      <div
                        className={`mb-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap pointer-events-none transition-all z-10 ${tooltipAlignClass} ${
                          isHovered
                            ? 'bg-white text-slate-950 shadow-lg'
                            : 'bg-white/10 text-amber-200 border border-white/10'
                        }`}
                      >
                        {item.valueLabel || item.value}
                      </div>
                    )}

                    <motion.div
                      initial={reducedMotion ? false : { scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: reducedMotion ? 0 : 0.34, delay: reducedMotion ? 0 : Math.min(idx * 0.025, 0.14), ease: [0.22, 1, 0.36, 1] }}
                      style={{
                        height: '100%',
                        transformOrigin: 'bottom',
                        background: isHovered
                          ? 'linear-gradient(180deg, #F5EEFF 0%, #FFB800 35%, #BE185D 100%)'
                          : isPeak
                          ? 'linear-gradient(180deg, #FAE8FF 0%, #E11D84 45%, rgba(217,70,239, 0.35) 100%)'
                          : isActive
                          ? 'linear-gradient(180deg, #FFB800 0%, #9333EA 65%, rgba(180, 83, 9, 0.18) 100%)'
                          : 'linear-gradient(180deg, rgba(217,70,239, 0.35) 0%, rgba(180, 83, 9, 0.16) 100%)',
                        boxShadow:
                          isHovered || isPeak
                            ? '0 0 22px rgba(217,70,239, 0.36)'
                            : 'none',
                      }}
                      className="w-full max-w-[38px] flex-1 rounded-t-xl transition-shadow duration-150"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* X-Axis Labels */}
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            {data.map((item) => (
              <span
                key={item.label}
                title={item.label}
                className="flex-1 min-w-[44px] text-center text-[10px] sm:text-[11px] font-medium text-slate-400 truncate"
              >
                {item.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Snappy animated circular SVG ring gauge matching the height of the bar chart.
 */
export function AnimatedDonutRing({ title, percentage, subtitle, footerNote }) {
  const reducedMotion = usePrefersReducedMotion();
  const size = 152;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percentage));
  const targetOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="h-full glass-card rounded-[22px] p-5 sm:p-6 flex flex-col justify-between items-center text-center gap-3">
      <div className="w-full flex items-center justify-between">
        <h2 className="font-heading font-bold text-base text-white">{title}</h2>
        <span className="w-2.5 h-2.5 rounded-full bg-[#E11D84] shadow-[0_0_12px_#E11D84]" />
      </div>

      <div className="relative flex items-center justify-center my-auto" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <defs>
            <linearGradient id="apnocityRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="55%" stopColor="#E11D84" />
              <stop offset="100%" stopColor="#FFB800" />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="url(#apnocityRingGrad)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={reducedMotion ? false : { strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: targetOffset }}
            transition={{ duration: reducedMotion ? 0 : 0.48, ease: [0.22, 1, 0.36, 1] }}
            style={{ filter: 'drop-shadow(0 0 8px rgba(217,70,239, 0.36))' }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-heading font-extrabold text-3xl text-white">{clamped}%</span>
          <span className="text-[11px] text-slate-300 mt-0.5">{subtitle}</span>
        </div>
      </div>

      {footerNote && <p className="text-xs text-slate-400 leading-relaxed">{footerNote}</p>}
    </div>
  );
}
