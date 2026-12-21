import { useState } from 'react';
import { useDialogFocus } from '../../components/admin/useDialogFocus';
import {
  Plus,
  Copy,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle2,
  Smartphone,
  ShieldCheck,
  Phone,
  Search,
  ChevronDown,
  SlidersHorizontal,
  FileText,
} from 'lucide-react';
import { useMyCityStore } from '../../data/store';
import { AVAILABLE_ICON_NAMES, CategoryIcon } from '../../components/common/CategoryIcon';

const FIELD_TYPES = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'boolean', label: 'Yes / No' },
  { value: 'photo', label: 'Photo Upload' },
  { value: 'document', label: 'Document Upload' },
  { value: 'price_range', label: 'Price Range' },
  { value: 'date_range', label: 'Date Range' },
];

const QUICK_FIELD_PRESETS = [
  { label: 'Experience (Years)', key: 'experience', fieldType: 'text', required: true, showOnCard: true },
  { label: 'Work Hours / Day', key: 'work_hours', fieldType: 'text', required: true, showOnCard: true },
  { label: 'Visit / Base Charge (₹)', key: 'visit_charge', fieldType: 'number', required: false, showOnCard: true },
];

export function CategoriesModule() {
  const { db, saveCategory, toggleCategoryStatus, deleteCategory } = useMyCityStore();
  const [selectedId, setSelectedId] = useState(db.categories[0]?.id || null);
  const [searchQuery, setSearchQuery] = useState('');
  const [editorTab, setEditorTab] = useState('basic'); // 'basic' | 'fields' | 'preview'
  const [previewTab, setPreviewTab] = useState('form');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [savedToast, setSavedToast] = useState('');
  const [confirmDeleteCat, setConfirmDeleteCat] = useState(null);
  const deleteDialogRef = useDialogFocus(!!confirmDeleteCat, () => setConfirmDeleteCat(null));

  const activeCategory = db.categories.find((c) => c.id === selectedId) || db.categories[0];

  const [draftCat, setDraftCat] = useState(() => (activeCategory ? { ...activeCategory } : {}));
  const [draftFields, setDraftFields] = useState(() =>
    activeCategory ? db.categoryFields.filter((f) => f.categoryId === activeCategory.id) : []
  );

  const filteredCategories = db.categories.filter((cat) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (cat.nameEn || '').toLowerCase().includes(q) ||
      (cat.nameMr || '').toLowerCase().includes(q)
    );
  });

  const selectCategory = (cat) => {
    setSelectedId(cat.id);
    setDraftCat({ ...cat });
    setDraftFields(db.categoryFields.filter((f) => f.categoryId === cat.id));
    setSavedToast('');
  };

  const handleNewCategory = () => {
    const newCat = {
      id: '',
      nameEn: 'New Service',
      nameMr: '',
      descriptionEn: 'Verified local service professionals available in your town.',
      descriptionMr: '',
      icon: 'Wrench',
      color: '#B45309',
      type: 'service_profile',
      parentId: null,
      order: db.categories.length + 1,
      subscriptionPrice: 199,
      pricePerDay: 0,
      aadhaarRequired: true,
      allTowns: true,
      townIds: [],
      status: 'draft',
      schemaVersion: 0,
    };
    setSelectedId('__new__');
    setDraftCat(newCat);
    setDraftFields([
      {
        id: `cf_new_1_${Date.now()}`,
        key: 'experience',
        labelEn: 'Experience (Years)',
        labelMr: '',
        fieldType: 'text',
        required: true,
        showOnCard: true,
        options: [],
      },
    ]);
    setEditorTab('basic');
  };

  const handleDuplicateTemplate = (sourceCat) => {
    const sourceFields = db.categoryFields.filter((f) => f.categoryId === sourceCat.id);
    setSelectedId('__new__');
    setDraftCat({
      ...sourceCat,
      id: '',
      nameEn: `${sourceCat.nameEn} Copy`,
      nameMr: '',
      status: 'draft',
      order: db.categories.length + 1,
      schemaVersion: 0,
    });
    setDraftFields(
      sourceFields.map((f, idx) => ({
        ...f,
        id: `cf_dup_${idx}_${Date.now()}`,
        categoryId: '',
      }))
    );
    setEditorTab('basic');
  };

  const addField = (preset = null) => {
    setDraftFields((prev) => [
      ...prev,
      {
        id: `cf_tmp_${Date.now()}_${prev.length}`,
        key: preset?.key || `field_${prev.length + 1}`,
        labelEn: preset?.label || 'New Field',
        labelMr: '',
        fieldType: preset?.fieldType || 'text',
        required: preset?.required ?? false,
        showOnCard: preset?.showOnCard ?? false,
        options: [],
      },
    ]);
  };

  const updateField = (idx, patch) => {
    setDraftFields((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
  };

  const removeField = (idx) => {
    setDraftFields((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = (publishStatus) => {
    const payload = { ...draftCat, status: publishStatus || draftCat.status };
    const savedId = saveCategory(payload, draftFields);
    if (savedId && !draftCat.id) {
      setSelectedId(savedId);
      setDraftCat((prev) => ({ ...prev, id: savedId, status: payload.status }));
    } else {
      setDraftCat((prev) => ({ ...prev, status: payload.status }));
    }
    setSavedToast(`Saved "${payload.nameEn}" as ${payload.status}!`);
    setTimeout(() => setSavedToast(''), 3000);
  };

  const handleConfirmDelete = () => {
    if (!confirmDeleteCat) return;
    const deletedName = confirmDeleteCat.nameEn;
    deleteCategory(confirmDeleteCat.id);
    const remaining = db.categories.filter((c) => c.id !== confirmDeleteCat.id);
    if (remaining[0]) {
      setSelectedId(remaining[0].id);
      setDraftCat({ ...remaining[0] });
      setDraftFields(db.categoryFields.filter((f) => f.categoryId === remaining[0].id));
    }
    setConfirmDeleteCat(null);
    setSavedToast(`Deleted "${deletedName}"`);
    setTimeout(() => setSavedToast(''), 3000);
  };

  const statusPill = (status) => {
    if (status === 'published') return 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30';
    if (status === 'hidden') return 'bg-amber-500/15 text-amber-300 border-amber-400/30';
    return 'bg-white/10 text-slate-300 border-white/15';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-slate-300">
          Pick a category on the left to edit its name, price, or signup questions.
        </p>
        <button
          type="button"
          onClick={handleNewCategory}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full coral-pill-glow text-white text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Clean Category List */}
        <div className="lg:col-span-4 glass-card rounded-[22px] p-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-heading font-bold text-sm text-white">
              Categories ({db.categories.length})
            </h2>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search category..."
              className="w-full pl-8 pr-3 py-2 rounded-xl glass-input text-xs"
            />
          </div>

          <div className="space-y-1.5 max-h-[65vh] overflow-y-auto thin-scroll pr-1">
            {filteredCategories.map((cat) => {
              const active = selectedId === cat.id;
              const fieldCount = db.categoryFields.filter((f) => f.categoryId === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectCategory(cat)}
                  className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center gap-3 ${
                    active
                      ? 'coral-pill-glow border-transparent text-white'
                      : 'bg-white/[0.04] border-white/10 text-slate-200 hover:bg-white/[0.08]'
                  }`}
                >
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 border border-white/15"
                    style={{ backgroundColor: cat.color || '#1E1B4B' }}
                  >
                    <CategoryIcon name={cat.icon} className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-xs truncate">{cat.nameEn}</p>
                    <p className={`text-[11px] truncate ${active ? 'text-white/80' : 'text-slate-400'}`}>
                      {fieldCount} fields • ₹
                      {cat.type === 'job_ad' ? `${cat.pricePerDay || 100}/day` : `${cat.subscriptionPrice ?? 199}/mo`}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize border shrink-0 ${
                      active ? 'bg-black/25 text-white border-white/25' : statusPill(cat.status)
                    }`}
                  >
                    {cat.status}
                  </span>
                </button>
              );
            })}
            {filteredCategories.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-6">No matching categories.</p>
            )}
          </div>
        </div>

        {/* Right: Focused 3-Tab Editor */}
        <div className="lg:col-span-8 glass-card rounded-[22px] p-5 sm:p-6 space-y-5">
          {/* Header with quick actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 border border-white/15"
                style={{ backgroundColor: draftCat.color || '#1E1B4B' }}
              >
                <CategoryIcon name={draftCat.icon} className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-heading font-bold text-base text-white truncate">
                    {draftCat.nameEn || 'New Category'}
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize border ${statusPill(
                      draftCat.status
                    )}`}
                  >
                    {draftCat.status || 'draft'}
                  </span>
                </div>
                {savedToast && (
                  <p className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {savedToast}
                  </p>
                )}
              </div>
            </div>

            {draftCat.id && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDuplicateTemplate(draftCat)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextStatus = draftCat.status === 'published' ? 'hidden' : 'published';
                    toggleCategoryStatus(draftCat.id, nextStatus);
                    setDraftCat((prev) => ({ ...prev, status: nextStatus }));
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-xs font-semibold text-amber-200"
                >
                  {draftCat.status === 'published' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {draftCat.status === 'published' ? 'Hide' : 'Publish'}
                </button>
                {draftCat.type !== 'job_ad' && (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteCat(draftCat)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-xs font-semibold text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 3 Clean Step/Section Tabs */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'basic', label: '1. Basic Info', icon: SlidersHorizontal },
              { id: 'fields', label: `2. Form Questions (${draftFields.length})`, icon: FileText },
              { id: 'preview', label: '3. App Preview', icon: Smartphone },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = editorTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEditorTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all ${
                    isActive
                      ? 'coral-pill-glow text-white'
                      : 'bg-white/[0.05] border border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: Basic Info */}
          {editorTab === 'basic' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-300 mb-1.5">Category Name</label>
                  <input
                    type="text"
                    value={draftCat.nameEn || ''}
                    onChange={(e) => setDraftCat({ ...draftCat, nameEn: e.target.value, nameMr: '' })}
                    placeholder="e.g. Plumber, Electrician, Solar Cleaning"
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-300 mb-1.5">Short Description (shown in app)</label>
                  <input
                    type="text"
                    value={draftCat.descriptionEn || ''}
                    onChange={(e) => setDraftCat({ ...draftCat, descriptionEn: e.target.value, descriptionMr: '' })}
                    placeholder="Short service summary shown to customers"
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1.5">Icon</label>
                  <select
                    value={draftCat.icon || 'Wrench'}
                    onChange={(e) => setDraftCat({ ...draftCat, icon: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm"
                  >
                    {AVAILABLE_ICON_NAMES.map((name) => (
                      <option key={name} value={name} className="bg-slate-900">
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1.5">
                    {draftCat.type === 'job_ad' ? 'Price / Day (₹)' : 'Monthly Price (₹)'}
                  </label>
                  <input
                    type="number"
                    value={draftCat.type === 'job_ad' ? draftCat.pricePerDay : draftCat.subscriptionPrice ?? 199}
                    onChange={(e) =>
                      draftCat.type === 'job_ad'
                        ? setDraftCat({ ...draftCat, pricePerDay: Number(e.target.value) })
                        : setDraftCat({ ...draftCat, subscriptionPrice: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-white/[0.04] border border-white/10 font-semibold text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!draftCat.aadhaarRequired}
                  onChange={(e) => setDraftCat({ ...draftCat, aadhaarRequired: e.target.checked })}
                  className="accent-[#B45309] w-4 h-4"
                />
                <span>Require Aadhaar Card Upload during provider signup</span>
              </label>

              {/* Collapsible Advanced Settings */}
              <div className="rounded-xl border border-white/10 bg-white/[0.02]">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="w-full flex items-center justify-between px-4 py-3 text-xs font-semibold text-slate-300 hover:text-white"
                >
                  <span>Advanced Settings (Category Type, Parent, Towns)</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
                </button>
                {showAdvanced && (
                  <div className="px-4 pb-4 pt-2 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Category Type</label>
                      <select
                        value={draftCat.type}
                        onChange={(e) => setDraftCat({ ...draftCat, type: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl glass-input"
                      >
                        <option value="service_profile" className="bg-slate-900">Service Profile</option>
                        <option value="vehicle_service" className="bg-slate-900">Vehicle Service (Driver / Tempo)</option>
                        <option value="job_ad" className="bg-slate-900">Job Ad</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Parent Category (Optional)</label>
                      <select
                        value={draftCat.parentId || ''}
                        onChange={(e) => setDraftCat({ ...draftCat, parentId: e.target.value || null })}
                        className="w-full px-3 py-2 rounded-xl glass-input"
                      >
                        <option value="" className="bg-slate-900">None (Top Level)</option>
                        {db.categories
                          .filter((c) => c.id !== draftCat.id)
                          .map((c) => (
                            <option key={c.id} value={c.id} className="bg-slate-900">
                              {c.nameEn}
                            </option>
                          ))}
                      </select>
                    </div>

                    <label className="sm:col-span-2 inline-flex items-center gap-2 font-semibold text-slate-300 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={!!draftCat.allTowns}
                        onChange={(e) => setDraftCat({ ...draftCat, allTowns: e.target.checked })}
                        className="accent-[#B45309]"
                      />
                      <span>Available in All Towns</span>
                    </label>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Form Questions */}
          {editorTab === 'fields' && (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-slate-300">
                  Name, Mobile, Photo &amp; Address are always asked automatically. Add extra questions below:
                </p>
                <button
                  type="button"
                  onClick={() => addField()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#B45309]/20 border border-[#B45309]/35 text-[#FDE68A] font-bold"
                >
                  <Plus className="w-3.5 h-3.5" /> Custom Question
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-slate-400">Quick add:</span>
                {QUICK_FIELD_PRESETS.map((preset) => (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => addField(preset)}
                    className="px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-200"
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                {draftFields.map((field, idx) => (
                  <div
                    key={field.id}
                    className="p-3 rounded-2xl bg-white/[0.04] border border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                  >
                    <input
                      type="text"
                      value={field.labelEn}
                      onChange={(e) => updateField(idx, { labelEn: e.target.value, labelMr: '' })}
                      placeholder="Question label (e.g. Experience)"
                      className="sm:col-span-5 px-3 py-2 rounded-lg glass-input"
                    />
                    <select
                      value={field.fieldType}
                      onChange={(e) => updateField(idx, { fieldType: e.target.value })}
                      className="sm:col-span-3 px-2.5 py-2 rounded-lg glass-input"
                    >
                      {FIELD_TYPES.map((ft) => (
                        <option key={ft.value} value={ft.value} className="bg-slate-900">
                          {ft.label}
                        </option>
                      ))}
                    </select>
                    <label className="sm:col-span-2 inline-flex items-center gap-1.5 font-medium text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!field.required}
                        onChange={(e) => updateField(idx, { required: e.target.checked })}
                        className="accent-[#B45309]"
                      />
                      Required
                    </label>
                    <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2">
                      <label className="inline-flex items-center gap-1 font-medium text-slate-300 cursor-pointer" title="Show this answer on the customer listing card">
                        <input
                          type="checkbox"
                          checked={!!field.showOnCard}
                          onChange={(e) => updateField(idx, { showOnCard: e.target.checked })}
                          className="accent-[#B45309]"
                        />
                        Card
                      </label>
                      <button
                        type="button"
                        onClick={() => removeField(idx)}
                        className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15"
                        aria-label="Remove field"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
                {draftFields.length === 0 && (
                  <p className="text-center text-slate-400 py-6 border border-dashed border-white/10 rounded-2xl">
                    No extra questions yet. Use Quick add or Custom Question above.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Live App Preview */}
          {editorTab === 'preview' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FBBF24]">
                  <Smartphone className="w-4 h-4" /> Mobile App Preview
                </span>
                <div className="inline-flex rounded-full bg-white/10 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPreviewTab('form')}
                    className={`px-3 py-1 rounded-full font-semibold ${
                      previewTab === 'form' ? 'coral-pill-glow text-white' : 'text-slate-300'
                    }`}
                  >
                    Join Form
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('card')}
                    className={`px-3 py-1 rounded-full font-semibold ${
                      previewTab === 'card' ? 'coral-pill-glow text-white' : 'text-slate-300'
                    }`}
                  >
                    Customer Card
                  </button>
                </div>
              </div>

              <div className="max-w-md mx-auto rounded-[26px] bg-[#FFFBF5] text-[#1E1B4B] p-4 space-y-3 min-h-[360px] shadow-2xl">
                {previewTab === 'form' ? (
                  <>
                    <div className="flex items-center gap-2 border-b border-[#1E1B4B]/10 pb-2.5">
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-white"
                        style={{ backgroundColor: draftCat.color || '#1E1B4B' }}
                      >
                        <CategoryIcon name={draftCat.icon} className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-heading font-bold text-xs">Join as {draftCat.nameEn}</p>
                        <p className="text-[10px] text-[#1E1B4B]/60">Auto-translated to Marathi in app</p>
                      </div>
                    </div>

                    <p className="text-[10px] font-bold uppercase text-[#1E1B4B]/50">Base Fields</p>
                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                      <span className="px-2.5 py-1.5 rounded-lg bg-white border border-[#1E1B4B]/10">Full Name *</span>
                      <span className="px-2.5 py-1.5 rounded-lg bg-white border border-[#1E1B4B]/10">Mobile No *</span>
                      <span className="px-2.5 py-1.5 rounded-lg bg-white border border-[#1E1B4B]/10">Profile Photo *</span>
                      <span className="px-2.5 py-1.5 rounded-lg bg-white border border-[#1E1B4B]/10">Address *</span>
                    </div>

                    <p className="text-[10px] font-bold uppercase text-[#1E1B4B]/50 pt-1">Custom Category Fields</p>
                    <div className="space-y-1.5">
                      {draftFields.map((f) => (
                        <div
                          key={f.id}
                          className="px-3 py-2 rounded-xl bg-white border border-[#1E1B4B]/15 flex items-center justify-between text-xs"
                        >
                          <span>
                            {f.labelEn} {f.required && <span className="text-rose-500">*</span>}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-[#1E1B4B]/10 font-semibold">
                            {f.fieldType}
                          </span>
                        </div>
                      ))}
                    </div>

                    {draftCat.aadhaarRequired && (
                      <div className="p-2.5 rounded-xl bg-[#10B981]/15 border border-[#10B981]/30 text-[11px] font-semibold text-[#059669]">
                        + Aadhaar Card Upload Required
                      </div>
                    )}

                    <div className="pt-2 space-y-1.5">
                      <div className="w-full py-2.5 rounded-full bg-[#F59E0B] text-[#1E1B4B] font-bold text-xs text-center">
                        {draftCat.type === 'job_ad'
                          ? `Pay ₹${draftCat.pricePerDay}/day & Advertise`
                          : `Subscribe ₹${draftCat.subscriptionPrice ?? 199}/mo & Add Service`}
                      </div>
                      {draftCat.type !== 'job_ad' && (
                        <p className="text-[10px] text-center text-[#1E1B4B]/60">
                          Goes live immediately on payment • Admin can inspect added details
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="space-y-3">
                    <p className="text-[11px] font-semibold text-[#1E1B4B]/60">
                      Customer Listing Preview ({draftCat.nameEn})
                    </p>
                    <div className="p-4 rounded-2xl bg-white border border-[#10B981]/40 shadow-sm space-y-2.5">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-heading font-bold text-sm">Sample Provider Name</p>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#059669] bg-[#10B981]/15 px-2 py-0.5 rounded-full">
                            <ShieldCheck className="w-3 h-3" /> Verified Profile
                          </span>
                        </div>
                        <span className="px-3 py-1.5 rounded-full bg-[#10B981] text-white text-[11px] font-bold inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" /> Call
                        </span>
                      </div>
                      <div className="space-y-1 text-xs text-[#1E1B4B]/75 pt-2 border-t border-[#1E1B4B]/10">
                        {draftFields
                          .filter((f) => f.showOnCard)
                          .map((f) => (
                            <p key={f.id}>
                              <strong>{f.labelEn}:</strong> Sample value
                            </p>
                          ))}
                        <p>
                          <strong>Address:</strong> Sangli, Maharashtra
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Save / Publish Footer */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={() => handleSave('draft')}
              className="px-4 py-2.5 rounded-full border border-white/20 text-xs font-bold text-slate-200 hover:bg-white/10"
            >
              Save as Draft
            </button>
            <button
              type="button"
              onClick={() => handleSave('published')}
              className="px-5 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shadow-sm"
            >
              Publish Category
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {confirmDeleteCat && (
        <div
          ref={deleteDialogRef}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-cat-title"
        >
          <div className="w-full max-w-md glass-panel rounded-[22px] p-6 space-y-4">
            <h3 id="delete-cat-title" className="font-heading font-bold text-lg text-white">
              Delete &ldquo;{confirmDeleteCat.nameEn}&rdquo;?
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              This removes the category and its{' '}
              <strong className="text-white">
                {db.categoryFields.filter((f) => f.categoryId === confirmDeleteCat.id).length}
              </strong>{' '}
              custom form fields from the app.{' '}
              {db.providers.filter((p) => p.categoryId === confirmDeleteCat.id).length > 0 && (
                <span className="text-rose-300 font-semibold">
                  ({db.providers.filter((p) => p.categoryId === confirmDeleteCat.id).length} existing provider record(s)
                  currently reference this category.)
                </span>
              )}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteCat(null)}
                className="px-4 py-2 rounded-full border border-white/15 text-xs font-bold text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
