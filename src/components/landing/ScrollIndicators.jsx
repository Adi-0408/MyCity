export function ScrollIndicators({ sections, activeIndex, scrollProgress, onSelect }) {
  const activeId = sections[activeIndex]?.id;
  const isDarkSection = activeId === 'how-it-works' || activeId === 'download';

  return (
    <>
      {/* Top thin scroll progress bar */}
      <div
        className="fixed top-0 left-0 right-0 h-[3px] z-[55] pointer-events-none bg-transparent"
        role="progressbar"
        aria-valuenow={Math.round(scrollProgress)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Page scroll progress"
      >
        <div
          className="h-full bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#10B981] origin-left transition-transform duration-100 ease-out"
          style={{ transform: `scaleX(${scrollProgress / 100})` }}
        />
      </div>

      {/* Right-edge vertical dot indicator */}
      <nav
        className="hidden md:flex fixed right-4 lg:right-6 top-1/2 -translate-y-1/2 z-30 flex-col gap-3"
        aria-label="Section navigation"
      >
        {sections.map((sec, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => onSelect(sec.id)}
              aria-label={`Jump to ${sec.label}`}
              className="group relative flex items-center justify-end p-1"
            >
              <span
                className={`pointer-events-none mr-2.5 px-2.5 py-1 rounded-full text-xs font-medium opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all whitespace-nowrap shadow-sm ${
                  isDarkSection
                    ? 'bg-[#FFFBF5] text-[#1E1B4B]'
                    : 'bg-[#1E1B4B] text-[#FFFBF5]'
                }`}
              >
                {sec.label}
              </span>
              <span
                className={`block rounded-full transition-all duration-200 ${
                  active
                    ? 'w-3 h-3 bg-[#F59E0B] ring-4 ring-[#F59E0B]/30'
                    : isDarkSection
                    ? 'w-2 h-2 bg-[#FFFBF5]/35 group-hover:bg-[#FFFBF5]/75'
                    : 'w-2 h-2 bg-[#1E1B4B]/25 group-hover:bg-[#1E1B4B]/60'
                }`}
              />
            </button>
          );
        })}
      </nav>
    </>
  );
}
