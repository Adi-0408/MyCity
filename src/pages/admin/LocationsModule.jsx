import { useMemo, useState } from 'react';
import {
  MapPin,
  Plus,
  Search,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  XCircle,
  SlidersHorizontal,
} from 'lucide-react';
import { useMyCityStore } from '../../data/store';

const LEVEL_OPTIONS = [
  {
    value: 'district',
    label: 'City / District',
    placeholder: 'e.g. Kolhapur',
    hint: 'Top-level region or city hub',
  },
  {
    value: 'taluka',
    label: 'Town / Taluka',
    placeholder: 'e.g. Vita, Kavathe Mahankal',
    hint: 'Town under a district',
  },
  {
    value: 'village',
    label: 'Village',
    placeholder: 'e.g. Bhilawadi, Brahmanal',
    hint: 'Village under a town',
  },
];

export function LocationsModule() {
  const { db, saveLocation, toggleLocationActive } = useMyCityStore();

  const [nameEn, setNameEn] = useState('');
  const [level, setLevel] = useState('taluka');
  const [parentId, setParentId] = useState('loc_sangli');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showInJobsPicker, setShowInJobsPicker] = useState(false);
  const [showInTownTabs, setShowInTownTabs] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const [search, setSearch] = useState('');
  const [expandedDistricts, setExpandedDistricts] = useState(() => ({ loc_sangli: true }));

  // Inline quick-add state: { parentId, level, value }
  const [quickAdd, setQuickAdd] = useState(null);

  const districts = useMemo(
    () => db.locations.filter((l) => l.level === 'district'),
    [db.locations]
  );
  const talukas = useMemo(
    () => db.locations.filter((l) => l.level === 'taluka'),
    [db.locations]
  );
  const villages = useMemo(
    () => db.locations.filter((l) => l.level === 'village'),
    [db.locations]
  );

  const handleLevelChange = (nextLevel) => {
    setLevel(nextLevel);
    if (nextLevel === 'district') {
      setShowInJobsPicker(true);
      setShowInTownTabs(false);
    } else if (nextLevel === 'taluka') {
      setParentId(districts[0]?.id || 'loc_sangli');
      setShowInJobsPicker(false);
      setShowInTownTabs(true);
    } else {
      setParentId(talukas[0]?.id || districts[0]?.id || 'loc_sangli');
      setShowInJobsPicker(false);
      setShowInTownTabs(true);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const trimmed = nameEn.trim();
    if (!trimmed || saving) return;

    setSaving(true);
    setSavedMsg('');
    const res = await saveLocation({
      nameEn: trimmed,
      level,
      parentId: level === 'district' ? null : parentId || null,
      showInJobsPicker,
      showInTownTabs,
      active: true,
    });
    setSaving(false);

    if (res?.ok !== false) {
      setNameEn('');
      setSavedMsg(`Added "${trimmed}"`);
      if (level !== 'district' && parentId) {
        const parent = db.locations.find((l) => l.id === parentId);
        const distToOpen = parent?.level === 'district' ? parent.id : parent?.districtId;
        if (distToOpen) {
          setExpandedDistricts((prev) => ({ ...prev, [distToOpen]: true }));
        }
      }
      setTimeout(() => setSavedMsg(''), 2500);
    }
  };

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    if (!quickAdd || !quickAdd.value.trim() || saving) return;
    const trimmed = quickAdd.value.trim();
    setSaving(true);
    await saveLocation({
      nameEn: trimmed,
      level: quickAdd.level,
      parentId: quickAdd.parentId,
      showInJobsPicker: false,
      showInTownTabs: true,
      active: true,
    });
    setSaving(false);
    setQuickAdd(null);
  };

  const toggleExpand = (id) => {
    setExpandedDistricts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const query = search.trim().toLowerCase();
  const matchesQuery = (loc) =>
    !query ||
    loc.nameEn?.toLowerCase().includes(query) ||
    loc.nameMr?.toLowerCase().includes(query);

  const activeLevelMeta = LEVEL_OPTIONS.find((o) => o.value === level) || LEVEL_OPTIONS[1];

  const parentOptions = useMemo(() => {
    if (level === 'taluka') {
      return districts.map((d) => ({ id: d.id, label: d.nameEn }));
    }
    if (level === 'village') {
      return talukas.map((t) => {
        const dist = districts.find((d) => d.id === t.parentId);
        return { id: t.id, label: dist ? `${t.nameEn} (${dist.nameEn})` : t.nameEn };
      });
    }
    return [];
  }, [level, districts, talukas]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Simple Add Location Form */}
      <form onSubmit={handleAdd} className="lg:col-span-4 glass-card rounded-[22px] p-5 space-y-4">
        <div>
          <h2 className="font-heading font-bold text-base text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#FBBF24]" />
            <span>Add New Place</span>
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Pick what you want to add, then enter its name.
          </p>
        </div>

        {/* 1. Segmented Type Selector */}
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-slate-300">1. Type of Place</span>
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-white/10">
            {LEVEL_OPTIONS.map((opt) => {
              const selected = level === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleLevelChange(opt.value)}
                  className={`py-2 px-2 rounded-lg text-[11px] font-bold transition ${
                    selected
                      ? 'bg-[#B45309] text-white shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Parent Selector (only when needed) */}
        {level !== 'district' && (
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              2. {level === 'taluka' ? 'Inside Which City / District?' : 'Inside Which Town / Taluka?'}
            </label>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl glass-input text-xs"
            >
              {parentOptions.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-slate-900">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* 3. Name Input */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            {level === 'district' ? '2.' : '3.'} Place Name
          </label>
          <input
            type="text"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder={activeLevelMeta.placeholder}
            className="w-full px-3 py-2.5 rounded-xl glass-input text-xs"
            required
          />
          <p className="text-[11px] text-slate-500 mt-1">
            Marathi translation is added automatically.
          </p>
        </div>

        {/* Optional Display Settings */}
        <div className="pt-1 border-t border-white/10">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 hover:text-slate-200"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{showAdvanced ? 'Hide display options' : 'Display options (optional)'}</span>
          </button>

          {showAdvanced && (
            <div className="mt-2.5 space-y-2 text-xs">
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showInTownTabs}
                  onChange={(e) => setShowInTownTabs(e.target.checked)}
                  className="accent-[#B45309]"
                />
                <span>Show in customer town filter</span>
              </label>
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showInJobsPicker}
                  onChange={(e) => setShowInJobsPicker(e.target.checked)}
                  className="accent-[#B45309]"
                />
                <span>Show in Jobs district picker</span>
              </label>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={saving || !nameEn.trim()}
          className="w-full py-2.5 rounded-full coral-pill-glow text-white text-xs font-bold disabled:opacity-50"
        >
          {saving ? 'Adding...' : `Add ${activeLevelMeta.label}`}
        </button>

        {savedMsg && (
          <p className="text-center text-xs font-semibold text-emerald-300">{savedMsg}</p>
        )}
      </form>

      {/* Right: Clean Collapsible Locations List */}
      <div className="lg:col-span-8 glass-card rounded-[22px] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-base text-white">Service Areas</h2>
            <p className="text-[11px] text-slate-400">
              {districts.length} cities • {talukas.length} towns • {villages.length} villages
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search city, town or village..."
              className="w-full pl-8 pr-3 py-2 rounded-xl glass-input text-xs"
            />
          </div>
        </div>

        <div className="space-y-3">
          {districts.map((dist) => {
            const distTowns = talukas.filter((l) => l.parentId === dist.id);
            const distVillagesCount = distTowns.reduce(
              (acc, t) => acc + villages.filter((v) => v.parentId === t.id).length,
              0
            );

            // Filter by search query
            const matchingTowns = distTowns.filter((t) => {
              const tVillages = villages.filter((v) => v.parentId === t.id);
              return matchesQuery(t) || tVillages.some(matchesQuery);
            });
            if (query && !matchesQuery(dist) && matchingTowns.length === 0) {
              return null;
            }

            const isExpanded = Boolean(query) || Boolean(expandedDistricts[dist.id]);

            return (
              <div
                key={dist.id}
                className="rounded-2xl bg-white/[0.04] border border-white/10 overflow-hidden"
              >
                {/* District Header */}
                <div className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleExpand(dist.id)}
                    className="flex items-center gap-2 text-left group"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-slate-400 group-hover:text-white" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white" />
                    )}
                    <MapPin className="w-4 h-4 text-[#FBBF24]" />
                    <div>
                      <span className="font-heading font-bold text-sm text-white">
                        {dist.nameEn}
                      </span>
                      {dist.nameMr && (
                        <span className="text-xs text-slate-400 ml-1.5">({dist.nameMr})</span>
                      )}
                      <span className="block text-[11px] text-slate-400">
                        {distTowns.length} {distTowns.length === 1 ? 'town' : 'towns'}
                        {distVillagesCount > 0 ? ` • ${distVillagesCount} villages` : ''}
                      </span>
                    </div>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setExpandedDistricts((prev) => ({ ...prev, [dist.id]: true }));
                        setQuickAdd({ parentId: dist.id, level: 'taluka', value: '' });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[11px] font-semibold text-slate-200"
                    >
                      <Plus className="w-3 h-3 text-[#FBBF24]" />
                      <span>Add Town</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleLocationActive(dist.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        dist.active
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {dist.active ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      {dist.active ? 'Active' : 'Hidden'}
                    </button>
                  </div>
                </div>

                {/* Expanded Towns & Villages */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-1 border-t border-white/10 space-y-2.5">
                    {quickAdd?.parentId === dist.id && quickAdd.level === 'taluka' && (
                      <form onSubmit={handleQuickAddSubmit} className="flex items-center gap-2 pt-2">
                        <input
                          type="text"
                          autoFocus
                          value={quickAdd.value}
                          onChange={(e) =>
                            setQuickAdd((prev) => ({ ...prev, value: e.target.value }))
                          }
                          placeholder={`New town in ${dist.nameEn}...`}
                          className="flex-1 px-3 py-1.5 rounded-xl glass-input text-xs"
                        />
                        <button
                          type="submit"
                          disabled={saving || !quickAdd.value.trim()}
                          className="px-3 py-1.5 rounded-xl bg-[#B45309] text-white text-xs font-bold disabled:opacity-50"
                        >
                          Add
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickAdd(null)}
                          className="px-2.5 py-1.5 rounded-xl bg-white/10 text-slate-300 text-xs"
                        >
                          Cancel
                        </button>
                      </form>
                    )}

                    {matchingTowns.length === 0 ? (
                      <p className="text-xs text-slate-500 py-2">
                        No towns added yet. Click &ldquo;+ Add Town&rdquo; above to add one.
                      </p>
                    ) : (
                      matchingTowns.map((tal) => {
                        const talVillages = villages.filter((v) => v.parentId === tal.id);
                        const visibleVillages = query
                          ? talVillages.filter(matchesQuery)
                          : talVillages;

                        return (
                          <div
                            key={tal.id}
                            className="rounded-xl bg-white/[0.03] border border-white/10 p-3 space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div>
                                <span className="font-semibold text-white">{tal.nameEn}</span>
                                {tal.nameMr && (
                                  <span className="text-slate-400 ml-1.5">({tal.nameMr})</span>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setQuickAdd({ parentId: tal.id, level: 'village', value: '' })
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[11px] font-medium text-slate-300"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>Village</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleLocationActive(tal.id)}
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                    tal.active
                                      ? 'bg-emerald-500/15 text-emerald-300'
                                      : 'bg-rose-500/15 text-rose-300'
                                  }`}
                                >
                                  {tal.active ? 'Active' : 'Hidden'}
                                </button>
                              </div>
                            </div>

                            {quickAdd?.parentId === tal.id && quickAdd.level === 'village' && (
                              <form
                                onSubmit={handleQuickAddSubmit}
                                className="flex items-center gap-2 pt-1"
                              >
                                <input
                                  type="text"
                                  autoFocus
                                  value={quickAdd.value}
                                  onChange={(e) =>
                                    setQuickAdd((prev) => ({ ...prev, value: e.target.value }))
                                  }
                                  placeholder={`New village in ${tal.nameEn}...`}
                                  className="flex-1 px-3 py-1.5 rounded-xl glass-input text-xs"
                                />
                                <button
                                  type="submit"
                                  disabled={saving || !quickAdd.value.trim()}
                                  className="px-3 py-1.5 rounded-xl bg-[#B45309] text-white text-xs font-bold disabled:opacity-50"
                                >
                                  Add
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setQuickAdd(null)}
                                  className="px-2.5 py-1.5 rounded-xl bg-white/10 text-slate-300 text-xs"
                                >
                                  Cancel
                                </button>
                              </form>
                            )}

                            {visibleVillages.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {visibleVillages.map((vil) => (
                                  <button
                                    key={vil.id}
                                    type="button"
                                    title="Click to toggle Active / Hidden"
                                    onClick={() => toggleLocationActive(vil.id)}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
                                      vil.active
                                        ? 'bg-white/[0.06] border-emerald-400/35 text-slate-200 hover:bg-white/[0.1]'
                                        : 'bg-white/[0.02] border-white/10 text-slate-500 hover:text-slate-300'
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        vil.active ? 'bg-emerald-400' : 'bg-slate-500'
                                      }`}
                                    />
                                    <span>
                                      {vil.nameEn}
                                      {vil.nameMr ? ` (${vil.nameMr})` : ''}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
