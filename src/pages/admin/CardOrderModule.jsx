import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GripVertical,
  Home,
  RotateCcw,
  Save,
  Sparkles,
  AlertCircle,
  X,
} from 'lucide-react';
import { useMyCityStore } from '../../data/store';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import { isWeddingEventsService } from '../../lib/weddingEventsConfig';

export function CardOrderModule() {
  const { db, reorderCategories } = useMyCityStore();

  const realCategories = useMemo(
    () => db.categories.filter((c) => c && c.id !== 'home' && c.id !== 'wedding'),
    [db.categories]
  );
  const homeCategories = useMemo(
    () => realCategories.filter((c) => !isWeddingEventsService(c)),
    [realCategories]
  );
  const weddingCategories = useMemo(
    () => realCategories.filter((c) => isWeddingEventsService(c)),
    [realCategories]
  );

  const [sectionTab, setSectionTab] = useState('home'); // 'home' | 'wedding'
  const [draftIdsBySection, setDraftIdsBySection] = useState({ home: null, wedding: null });
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: string }

  const sectionCategories = sectionTab === 'wedding' ? weddingCategories : homeCategories;
  const baselineIds = useMemo(() => sectionCategories.map((c) => c.id), [sectionCategories]);

  const activeDraftIds = draftIdsBySection[sectionTab];

  const orderedCards = useMemo(() => {
    if (!activeDraftIds || activeDraftIds.length === 0) return sectionCategories;
    const byId = new Map(sectionCategories.map((c) => [c.id, c]));
    const ordered = activeDraftIds.map((id) => byId.get(id)).filter(Boolean);
    const seen = new Set(ordered.map((c) => c.id));
    sectionCategories.forEach((c) => {
      if (!seen.has(c.id)) ordered.push(c);
    });
    return ordered;
  }, [activeDraftIds, sectionCategories]);

  const currentIds = useMemo(() => orderedCards.map((c) => c.id), [orderedCards]);

  const isDirty = useMemo(() => {
    if (!activeDraftIds) return false;
    if (currentIds.length !== baselineIds.length) return false;
    return currentIds.some((id, idx) => id !== baselineIds[idx]);
  }, [activeDraftIds, currentIds, baselineIds]);

  const updateDraft = (nextIds) => {
    setDraftIdsBySection((prev) => ({ ...prev, [sectionTab]: nextIds }));
  };

  const moveCard = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= currentIds.length || fromIdx === toIdx) return;
    const next = [...currentIds];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    updateDraft(next);
  };

  const handleDrop = (targetId) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const fromIdx = currentIds.indexOf(draggedId);
    const toIdx = currentIds.indexOf(targetId);
    if (fromIdx !== -1 && toIdx !== -1) {
      moveCard(fromIdx, toIdx);
    }
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleReset = () => {
    setDraftIdsBySection((prev) => ({ ...prev, [sectionTab]: null }));
    setFeedback(null);
  };

  const handleSave = async () => {
    if (!isDirty || saving) return;
    setSaving(true);
    setFeedback(null);
    const label = sectionTab === 'wedding' ? 'Wedding & Events' : 'Home Services';
    const res = await reorderCategories(sectionTab, currentIds);
    setSaving(false);
    if (res?.ok) {
      setDraftIdsBySection((prev) => ({ ...prev, [sectionTab]: null }));
      setFeedback({
        type: 'success',
        text: `Saved ${label} card order (${currentIds.length} cards). The web app & mobile app will show this exact sequence.`,
      });
    } else {
      setFeedback({
        type: 'error',
        text: res?.error || 'Could not save card order. Please try again.',
      });
    }
  };

  const tabs = [
    {
      id: 'home',
      label: 'Home Services',
      subtitle: 'Electrician, plumber, drivers & daily repairs',
      count: homeCategories.length,
      icon: Home,
      dirty:
        Boolean(draftIdsBySection.home) &&
        draftIdsBySection.home.some((id, i) => id !== homeCategories[i]?.id),
    },
    {
      id: 'wedding',
      label: 'Wedding & Events',
      subtitle: 'Parlour, catering, decor, halls & artists',
      count: weddingCategories.length,
      icon: Sparkles,
      dirty:
        Boolean(draftIdsBySection.wedding) &&
        draftIdsBySection.wedding.some((id, i) => id !== weddingCategories[i]?.id),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Intro & Actions Bar */}
      <div className="glass-card rounded-[22px] p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-heading font-bold text-base sm:text-lg text-[#2e0a24]">
            Arrange App Service Cards
          </h2>
          <p className="text-xs sm:text-sm text-[#5e4d5c] leading-relaxed">
            Drag and drop any card—or use the arrow buttons—to set the exact order shown in the app&apos;s 2-column grid. Click <strong>Save Order</strong> to apply.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!isDirty || saving}
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-[#dfd5e1] text-xs font-semibold text-[#3d0e31] hover:bg-[#f6f1f7] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            disabled={!isDirty || saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#ee6244] hover:bg-[#dc5235] text-white text-xs font-bold shadow-[0_6px_16px_-6px_rgba(238,98,68,0.55)] disabled:opacity-45 disabled:cursor-not-allowed transition-all"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : isDirty ? 'Save Order' : 'Order Saved'}</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold border ${
            feedback.type === 'error'
              ? 'bg-[#f9e6e8] border-[#e8c3c9] text-[#8f1f33]'
              : 'bg-[#e3efe0] border-[#c4dfc0] text-[#245320]'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 opacity-70 hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Home Services / Wedding & Events Tabs */}
      <div
        role="tablist"
        aria-label="Service sections"
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = sectionTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSectionTab(tab.id)}
              className={`text-left rounded-[18px] p-3.5 sm:p-4 border transition-all duration-150 flex items-center justify-between gap-3 ${
                isActive
                  ? 'bg-[#3d0e31] border-[#5d1d4a] text-white shadow-[0_12px_26px_-14px_rgba(61,14,49,0.55)]'
                  : 'bg-white border-[#e2d8e4] text-[#2e0a24] hover:border-[#ee6244]/50'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isActive
                      ? 'bg-[#ee6244] text-white'
                      : 'bg-[#f6eff7] border border-[#e4dae6] text-[#5d1d4a]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-heading font-bold text-sm sm:text-base flex items-center gap-2 truncate">
                    <span>{tab.label}</span>
                    {tab.dirty && (
                      <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-[#ee6244] text-white">
                        Unsaved
                      </span>
                    )}
                  </p>
                  <p className={`text-[11px] truncate ${isActive ? 'text-white/75' : 'text-[#6d5d6b]'}`}>
                    {tab.subtitle}
                  </p>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-extrabold shrink-0 ${
                  isActive
                    ? 'bg-white/15 text-white border border-white/20'
                    : 'bg-[#f6eff7] text-[#5d1d4a] border border-[#e4dae6]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Visual Draggable Card Grid (Matches App 2-Column Layout on mobile/tablet, 4-Column on desktop) */}
      <div className="glass-card rounded-[22px] p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6d5d6b]">
          <span>
            Showing <strong>{orderedCards.length}</strong> cards — Position{' '}
            <strong>#1 &amp; #2</strong> appear on Row 1 in the mobile app.
          </span>
          {isDirty && (
            <span className="px-2.5 py-1 rounded-full bg-[#fbeee6] border border-[#edd0bc] text-[#8c471b] font-bold">
              Unsaved changes — click Save Order
            </span>
          )}
        </div>

        {orderedCards.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#6d5d6b] border border-dashed border-[#dfd5e1] rounded-2xl">
            No cards found in this section yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {orderedCards.map((cat, idx) => {
              const isDragging = draggedId === cat.id;
              const isDragOver = dragOverId === cat.id && draggedId !== cat.id;
              const isHidden = cat.status && cat.status !== 'published' && cat.status !== 'active' && cat.status !== 'live';
              return (
                <div
                  key={cat.id}
                  draggable
                  onDragStart={(e) => {
                    setDraggedId(cat.id);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', cat.id);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverId !== cat.id) setDragOverId(cat.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverId === cat.id) setDragOverId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDrop(cat.id);
                  }}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverId(null);
                  }}
                  className={`group relative flex flex-col items-center justify-between text-center gap-3 p-4 rounded-[20px] border transition-all duration-150 cursor-grab active:cursor-grabbing select-none ${
                    isDragging
                      ? 'opacity-45 scale-[0.98] bg-[#f4edf5] border-[#ee6244]'
                      : isDragOver
                      ? 'bg-[#fff3ef] border-[#ee6244] ring-2 ring-[#ee6244]/40 scale-[1.01]'
                      : 'bg-[#f6eff7] hover:bg-white border-[#e4dae6] hover:border-[#ee6244]/50 shadow-[0_2px_10px_-6px_rgba(61,14,49,0.08)]'
                  }`}
                >
                  {/* Top row: Position Badge + Drag Handle */}
                  <div className="w-full flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-[#3d0e31] text-white text-[10.5px] font-extrabold">
                      #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      {isHidden && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#fbeee6] border border-[#edd0bc] text-[#8c471b] text-[9px] font-bold">
                          Hidden
                        </span>
                      )}
                      <GripVertical className="w-4 h-4 text-[#7c6a7a] group-hover:text-[#3d0e31]" />
                    </div>
                  </div>

                  {/* Card Icon & Name */}
                  <div className="flex flex-col items-center gap-2.5 my-1">
                    <div
                      className="w-14 h-14 rounded-2xl bg-white border border-[#e4dae6] shadow-[0_6px_16px_-8px_rgba(61,14,49,0.16)] flex items-center justify-center overflow-hidden"
                      style={
                        cat.iconUrl
                          ? undefined
                          : { backgroundColor: cat.color || '#3d0e31', color: '#ffffff' }
                      }
                    >
                      <CategoryIcon
                        name={cat.icon}
                        iconUrl={cat.iconUrl}
                        className={cat.iconUrl ? 'w-full h-full object-cover' : 'w-6 h-6'}
                      />
                    </div>
                    <p className="font-heading font-semibold text-xs sm:text-sm text-[#2e0a24] leading-snug line-clamp-2 max-w-[150px]">
                      {cat.nameEn}
                    </p>
                  </div>

                  {/* Quick Move Controls (touch/keyboard friendly) */}
                  <div className="w-full flex items-center justify-center gap-1.5 pt-1 border-t border-[#e4dae6]/80">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveCard(idx, idx - 1);
                      }}
                      aria-label={`Move ${cat.nameEn} earlier`}
                      title="Move earlier"
                      className="flex-1 inline-flex items-center justify-center py-1.5 rounded-lg bg-white hover:bg-[#3d0e31] hover:text-white border border-[#dfd5e1] text-[#3d0e31] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === orderedCards.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveCard(idx, idx + 1);
                      }}
                      aria-label={`Move ${cat.nameEn} later`}
                      title="Move later"
                      className="flex-1 inline-flex items-center justify-center py-1.5 rounded-lg bg-white hover:bg-[#3d0e31] hover:text-white border border-[#dfd5e1] text-[#3d0e31] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
