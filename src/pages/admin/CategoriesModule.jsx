import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDialogFocus } from '../../components/admin/useDialogFocus';
import {
  Plus,
  Copy,
  Trash2,
  CheckCircle2,
  Smartphone,
  ShieldCheck,
  Phone,
  Search,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  GripVertical,
  Wrench,
  Car,
  GraduationCap,
  Utensils,
  Sparkles,
  Check,
  X,
  AlertCircle,
  Upload,
  SlidersHorizontal,
  RotateCw,
  RotateCcw,
  Camera,
} from 'lucide-react';
import { useMyCityStore } from '../../data/store';
import { ThemedSelect } from '../../components/common/ThemedSelect';
import { AVAILABLE_ICON_NAMES, CategoryIcon } from '../../components/common/CategoryIcon';
import {
  getDefaultPhotoSlotsForService,
  normalizePhotoSlots,
} from '../../lib/photoSlotsConfig';
import { CAR_RENTAL_CANONICAL_FIELDS, isCarRentalService } from '../../lib/carRentalConfig';
import { TEMPO_RENTAL_CANONICAL_FIELDS, isTempoRentalService } from '../../lib/tempoRentalConfig';
import { HOUSEKEEPING_CANONICAL_FIELDS, isHousekeepingService } from '../../lib/housekeepingConfig';
import { BABY_CAREGIVER_CANONICAL_FIELDS, isBabyCaregiverService } from '../../lib/babyCaregiverConfig';
import { SENIOR_CAREGIVER_CANONICAL_FIELDS, isSeniorCaregiverService } from '../../lib/seniorCaregiverConfig';
import { TRADE_SERVICE_CANONICAL_FIELDS, isTradeService } from '../../lib/tradeServiceConfig';
import {
  getWeddingEventConfig,
  getRequiredPhotoCount,
  isWeddingEventsService,
} from '../../lib/weddingEventsConfig';

function getCanonicalFieldsForCategory(cat) {
  if (!cat || cat.type === 'job_ad') return [];
  const wedding = getWeddingEventConfig(cat);
  if (wedding) return wedding.fields;
  if (isCarRentalService(cat)) return CAR_RENTAL_CANONICAL_FIELDS;
  if (isTempoRentalService(cat)) return TEMPO_RENTAL_CANONICAL_FIELDS;
  if (isHousekeepingService(cat)) return HOUSEKEEPING_CANONICAL_FIELDS;
  if (isBabyCaregiverService(cat)) return BABY_CAREGIVER_CANONICAL_FIELDS;
  if (isSeniorCaregiverService(cat)) return SENIOR_CAREGIVER_CANONICAL_FIELDS;
  if (isTradeService(cat)) return TRADE_SERVICE_CANONICAL_FIELDS;
  return [];
}

const FIELD_TYPES = [
  { value: 'text', label: 'Short Text' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown (Choices)' },
  { value: 'multiselect', label: 'Multi-Select (Checkboxes)' },
  { value: 'boolean', label: 'Yes / No' },
  { value: 'photo', label: 'Photo Upload' },
  { value: 'multi_photo', label: 'Multi Photo (4 Photos)' },
  { value: 'document', label: 'Document Upload' },
  { value: 'price_range', label: 'Price Range' },
  { value: 'date_range', label: 'Date Range' },
];

const QUICK_FIELD_PRESETS = [
  { label: 'Experience (Years)', key: 'experience', fieldType: 'text', required: true, showOnCard: true },
  { label: 'Work Hours / Day', key: 'work_hours', fieldType: 'text', required: true, showOnCard: true },
  { label: 'Visit / Base Charge (₹)', key: 'visit_charge', fieldType: 'number', required: false, showOnCard: true },
  {
    label: 'Working Days',
    key: 'working_days',
    fieldType: 'dropdown',
    required: false,
    showOnCard: true,
    options: [
      { en: 'Mon - Sat', mr: '' },
      { en: 'All 7 Days', mr: '' },
      { en: 'Weekends Only', mr: '' },
    ],
  },
  { label: 'Service Area', key: 'service_area', fieldType: 'text', required: false, showOnCard: true },
  {
    label: 'Vehicle Type',
    key: 'vehicle_type',
    fieldType: 'dropdown',
    required: true,
    showOnCard: true,
    options: [
      { en: 'Auto / Rickshaw', mr: '' },
      { en: 'Car / Cab', mr: '' },
      { en: 'Tempo / Mini Truck', mr: '' },
    ],
  },
  { label: 'License / Certificate', key: 'license_photo', fieldType: 'document', required: false, showOnCard: false },
];

const STARTER_TEMPLATES = [
  {
    id: 'home_service',
    title: 'Trade / Skilled Service (15 Services)',
    subtitle: 'Electrician, Plumber, AC, CCTV, Solar, JCB...',
    icon: 'Wrench',
    color: '#9333EA',
    type: 'service_profile',
    subscriptionPrice: 199,
    descriptionEn: 'Verified local skilled technicians and trade professionals near you.',
    IconComponent: Wrench,
    fields: TRADE_SERVICE_CANONICAL_FIELDS,
  },
  {
    id: 'car_rental',
    title: 'Four Wheeler / Car Rental',
    subtitle: 'Car Brand, 4 Photos, Seating, Outstation',
    icon: 'Car',
    color: '#2563EB',
    type: 'vehicle_service',
    subscriptionPrice: 299,
    descriptionEn: 'Four-wheeler rental cars and verified local/outstation drivers.',
    IconComponent: Car,
    fields: CAR_RENTAL_CANONICAL_FIELDS,
  },
  {
    id: 'tempo_rental',
    title: 'Tempo / Goods Transport',
    subtitle: 'Load Capacity, 4 Photos, Shifting Services',
    icon: 'Truck',
    color: '#0369A1',
    type: 'vehicle_service',
    subscriptionPrice: 299,
    descriptionEn: 'Tempo, pickup, truck and goods transport with house & commercial shifting.',
    IconComponent: Car,
    fields: TEMPO_RENTAL_CANONICAL_FIELDS,
  },
  {
    id: 'housekeeping',
    title: 'Housekeeping Service',
    subtitle: 'Gender, Age, Work Details Checklist',
    icon: 'Sparkles',
    color: '#7C3AED',
    type: 'service_profile',
    subscriptionPrice: 0,
    descriptionEn: 'Trusted local housekeeping and home cleaning professionals.',
    IconComponent: Sparkles,
    fields: HOUSEKEEPING_CANONICAL_FIELDS,
  },
  {
    id: 'baby_caregiver',
    title: 'Baby Caregivers',
    subtitle: 'Newborn/Infant Care, Age Group, Work Type',
    icon: 'Baby',
    color: '#EC4899',
    type: 'service_profile',
    subscriptionPrice: 199,
    descriptionEn: 'Experienced and caring local baby caregivers and nannies.',
    IconComponent: Sparkles,
    fields: BABY_CAREGIVER_CANONICAL_FIELDS,
  },
  {
    id: 'senior_caregiver',
    title: 'Senior & Patient Caregivers',
    subtitle: 'Elderly Care, Bedridden Care, 24-Hr Care',
    icon: 'HeartHandshake',
    color: '#0D9488',
    type: 'service_profile',
    subscriptionPrice: 199,
    descriptionEn: 'Compassionate elderly and patient caregivers for home and hospital support.',
    IconComponent: Sparkles,
    fields: SENIOR_CAREGIVER_CANONICAL_FIELDS,
  },
  {
    id: 'vehicle_service',
    title: 'Vehicle / Driver',
    subtitle: 'Driver, Cab, Auto, Tempo & Goods',
    icon: 'Car',
    color: '#0369A1',
    type: 'vehicle_service',
    subscriptionPrice: 299,
    descriptionEn: 'Reliable drivers and transport vehicles available for local and outstation trips.',
    IconComponent: Car,
    fields: [
      {
        key: 'vehicle_type',
        labelEn: 'Vehicle Type',
        fieldType: 'dropdown',
        required: true,
        showOnCard: true,
        options: [
          { en: 'Auto / Rickshaw', mr: '' },
          { en: 'Car / Cab', mr: '' },
          { en: 'Tempo / Mini Truck', mr: '' },
        ],
      },
      { key: 'work_hours', labelEn: 'Work Hours / Day', fieldType: 'text', required: true, showOnCard: true, options: [] },
      { key: 'service_area', labelEn: 'Service Area', fieldType: 'text', required: false, showOnCard: true, options: [] },
    ],
  },
  {
    id: 'tutor',
    title: 'Tutor / Class',
    subtitle: 'Tuition, Coaching, Music, Dance',
    icon: 'GraduationCap',
    color: '#6D28D9',
    type: 'service_profile',
    subscriptionPrice: 199,
    descriptionEn: 'Experienced local teachers and coaching classes for students.',
    IconComponent: GraduationCap,
    fields: [
      { key: 'subjects', labelEn: 'Subjects / Skills Taught', fieldType: 'text', required: true, showOnCard: true, options: [] },
      { key: 'experience', labelEn: 'Experience (Years)', fieldType: 'text', required: true, showOnCard: true, options: [] },
      {
        key: 'working_days',
        labelEn: 'Working Days',
        fieldType: 'dropdown',
        required: false,
        showOnCard: true,
        options: [
          { en: 'Mon - Sat', mr: '' },
          { en: 'All 7 Days', mr: '' },
          { en: 'Weekends Only', mr: '' },
        ],
      },
    ],
  },
  {
    id: 'food',
    title: 'Food / Catering',
    subtitle: 'Tiffin, Cook, Catering, Bakery',
    icon: 'Utensils',
    color: '#BE123C',
    type: 'service_profile',
    subscriptionPrice: 249,
    descriptionEn: 'Homemade tiffin services, cooks, and local event caterers.',
    IconComponent: Utensils,
    fields: [
      {
        key: 'food_type',
        labelEn: 'Food Type',
        fieldType: 'dropdown',
        required: true,
        showOnCard: true,
        options: [
          { en: 'Veg', mr: '' },
          { en: 'Non-Veg', mr: '' },
          { en: 'Veg & Non-Veg', mr: '' },
        ],
      },
      { key: 'visit_charge', labelEn: 'Starting Price (₹)', fieldType: 'number', required: false, showOnCard: true, options: [] },
      {
        key: 'working_days',
        labelEn: 'Working Days',
        fieldType: 'dropdown',
        required: false,
        showOnCard: true,
        options: [
          { en: 'Mon - Sat', mr: '' },
          { en: 'All 7 Days', mr: '' },
          { en: 'Weekends Only', mr: '' },
        ],
      },
    ],
  },
];

function slugKey(label, fallback) {
  const cleaned = String(label || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  return cleaned || fallback;
}

function optionsToText(options) {
  if (!Array.isArray(options)) return '';
  return options
    .map((o) => (typeof o === 'string' ? o : o?.en || ''))
    .filter(Boolean)
    .join(', ');
}

function textToOptions(raw) {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((en) => ({ en, mr: '' }));
}

function snapshot(cat, fields) {
  return JSON.stringify({
    nameEn: cat?.nameEn || '',
    descriptionEn: cat?.descriptionEn || '',
    icon: cat?.icon || 'Wrench',
    iconUrl: cat?.iconUrl || '',
    color: cat?.color || '#9333EA',
    type: cat?.type || 'service_profile',
    parentId: cat?.parentId || null,
    subscriptionPrice: Number(cat?.subscriptionPrice ?? 199),
    pricePerDay: Number(cat?.pricePerDay ?? 0),
    aadhaarRequired: true,
    allTowns: Boolean(cat?.allTowns),
    townIds: Array.isArray(cat?.townIds) ? [...cat.townIds].sort() : [],
    fields: (fields || []).map((f) => ({
      id: f.id,
      key: f.key,
      labelEn: f.labelEn || '',
      fieldType: f.fieldType || 'text',
      required: Boolean(f.required),
      showOnCard: Boolean(f.showOnCard),
      options: (f.options || []).map((o) => (typeof o === 'string' ? o : o?.en || '')),
    })),
  });
}

function statusLabel(status) {
  if (status === 'published') return 'Live';
  if (status === 'hidden') return 'Hidden';
  return 'Draft';
}

export function CategoriesModule() {
  const { db, saveCategory, toggleCategoryStatus, reorderCategories, deleteCategory } = useMyCityStore();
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
  const [selectedId, setSelectedId] = useState(
    () => realCategories[0]?.id || null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [reorderMode, setReorderMode] = useState(false);
  const [draftOrderIds, setDraftOrderIds] = useState([]);
  const [savingOrder, setSavingOrder] = useState(false);
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [previewTab, setPreviewTab] = useState('form');
  const [showPreviewMobile, setShowPreviewMobile] = useState(false);
  const [savedToast, setSavedToast] = useState('');
  const [confirmDeleteCat, setConfirmDeleteCat] = useState(null);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null); // () => void
  const [logoError, setLogoError] = useState('');
  const [logoMeta, setLogoMeta] = useState(null); // { width, height }
  const [logoRawSrc, setLogoRawSrc] = useState('');
  const [logoAdjustOpen, setLogoAdjustOpen] = useState(false);
  const [logoZoom, setLogoZoom] = useState(1);
  const [logoOffsetX, setLogoOffsetX] = useState(0);
  const [logoOffsetY, setLogoOffsetY] = useState(0);
  const [logoRotate, setLogoRotate] = useState(0);
  const logoDragRef = useRef(null);
  const logoInputRef = useRef(null);

  const deleteDialogRef = useDialogFocus(!!confirmDeleteCat, () => setConfirmDeleteCat(null));
  const templateDialogRef = useDialogFocus(showTemplateModal, () => setShowTemplateModal(false));
  const unsavedDialogRef = useDialogFocus(!!pendingAction, () => setPendingAction(null));
  const logoAdjustDialogRef = useDialogFocus(logoAdjustOpen, () => setLogoAdjustOpen(false));

  const activeCategory = realCategories.find((c) => c.id === selectedId) || realCategories[0];

  const [draftCat, setDraftCat] = useState(() => (activeCategory ? { ...activeCategory } : {}));
  const [draftFields, setDraftFields] = useState(() =>
    activeCategory ? db.categoryFields.filter((f) => f.categoryId === activeCategory.id) : []
  );
  const [baselineSnap, setBaselineSnap] = useState(() =>
    snapshot(
      activeCategory || {},
      activeCategory ? db.categoryFields.filter((f) => f.categoryId === activeCategory.id) : []
    )
  );

  const isNew = selectedId === '__new__' || !draftCat.id;
  const isDirty = useMemo(() => snapshot(draftCat, draftFields) !== baselineSnap, [draftCat, draftFields, baselineSnap]);

  const sectionCategories = sectionTab === 'wedding' ? weddingCategories : homeCategories;

  const isOrderDirty = useMemo(() => {
    if (!reorderMode) return false;
    const baseline = sectionCategories.map((c) => c.id);
    if (draftOrderIds.length !== baseline.length) return false;
    return draftOrderIds.some((id, idx) => id !== baseline[idx]);
  }, [reorderMode, draftOrderIds, sectionCategories]);

  const orderedSectionCategories = useMemo(() => {
    if (!reorderMode || draftOrderIds.length === 0) return sectionCategories;
    const byId = new Map(sectionCategories.map((c) => [c.id, c]));
    const ordered = draftOrderIds.map((id) => byId.get(id)).filter(Boolean);
    const seen = new Set(ordered.map((c) => c.id));
    sectionCategories.forEach((c) => {
      if (!seen.has(c.id)) ordered.push(c);
    });
    return ordered;
  }, [reorderMode, draftOrderIds, sectionCategories]);

  const filteredCategories = reorderMode
    ? orderedSectionCategories
    : sectionCategories.filter((cat) => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        return (
          (cat.nameEn || '').toLowerCase().includes(q) ||
          (cat.nameMr || '').toLowerCase().includes(q)
        );
      });

  const enterReorderMode = () => {
    setSearchQuery('');
    setDraftOrderIds(sectionCategories.map((c) => c.id));
    setReorderMode(true);
    setDraggedId(null);
    setDragOverId(null);
  };

  const exitReorderMode = () => {
    setReorderMode(false);
    setDraftOrderIds([]);
    setDraggedId(null);
    setDragOverId(null);
  };

  const moveOrderItem = (fromIdx, toIdx) => {
    setDraftOrderIds((prev) => {
      if (toIdx < 0 || toIdx >= prev.length || fromIdx === toIdx) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const handleOrderDrop = (targetId) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    setDraftOrderIds((prev) => {
      const fromIdx = prev.indexOf(draggedId);
      const toIdx = prev.indexOf(targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleSaveOrder = async () => {
    if (!isOrderDirty || savingOrder) return;
    setSavingOrder(true);
    const label = sectionTab === 'wedding' ? 'Wedding & Events' : 'Home Services';
    const res = await reorderCategories(sectionTab, draftOrderIds);
    setSavingOrder(false);
    if (res?.ok) {
      setReorderMode(false);
      setDraftOrderIds([]);
      setSavedToast(`Saved ${label} order (${draftOrderIds.length} cards) — live in app!`);
      setTimeout(() => setSavedToast(''), 4000);
    } else {
      setSavedToast(`Error saving order: ${res?.error || 'Please try again.'}`);
      setTimeout(() => setSavedToast(''), 4500);
    }
  };

  const guardUnsaved = (action) => {
    if (isDirty) {
      setPendingAction(() => action);
    } else {
      action();
    }
  };

  const loadCategory = (cat) => {
    const nextFields = db.categoryFields
      .filter((f) => f.categoryId === cat.id)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    setSelectedId(cat.id);
    setDraftCat({ ...cat });
    setDraftFields(nextFields);
    setBaselineSnap(snapshot(cat, nextFields));
    setLogoError('');
    setLogoMeta(null);
    setLogoRawSrc('');
    setLogoAdjustOpen(false);
    setSavedToast('');
  };

  const startFromTemplate = (template) => {
    const now = Date.now();
    const newCat = {
      id: '',
      nameEn: template ? template.title : 'New Service',
      nameMr: '',
      descriptionEn: template
        ? template.descriptionEn
        : 'Verified local service professionals available in your town.',
      descriptionMr: '',
      icon: template ? template.icon : 'Wrench',
      color: template ? template.color : '#9333EA',
      type: template ? template.type : 'service_profile',
      parentId: null,
      order: db.categories.length + 1,
      subscriptionPrice: template ? template.subscriptionPrice : 199,
      pricePerDay: 0,
      aadhaarRequired: true,
      allTowns: true,
      townIds: [],
      status: 'draft',
      schemaVersion: 0,
    };
    const newFields = template
      ? template.fields.map((f, idx) => ({
          id: `cf_new_${idx}_${now}`,
          key: f.key,
          labelEn: f.labelEn,
          labelMr: '',
          fieldType: f.fieldType,
          required: f.required,
          showOnCard: f.showOnCard,
          options: f.options || [],
        }))
      : [
          {
            id: `cf_new_0_${now}`,
            key: 'experience',
            labelEn: 'Experience (Years)',
            labelMr: '',
            fieldType: 'text',
            required: true,
            showOnCard: true,
            options: [],
          },
        ];
    setSelectedId('__new__');
    setDraftCat(newCat);
    setDraftFields(newFields);
    setBaselineSnap(snapshot({}, [])); // immediately mark as dirty so Save is obvious
    setShowTemplateModal(false);
    setSavedToast('');
  };

  const handleDuplicateTemplate = (sourceCat) => {
    const sourceFields = db.categoryFields
      .filter((f) => f.categoryId === sourceCat.id)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    const dupCat = {
      ...sourceCat,
      id: '',
      nameEn: `${sourceCat.nameEn} Copy`,
      nameMr: '',
      status: 'draft',
      order: db.categories.length + 1,
      schemaVersion: 0,
    };
    const dupFields = sourceFields.map((f, idx) => ({
      ...f,
      id: `cf_dup_${idx}_${Date.now()}`,
      categoryId: '',
    }));
    setSelectedId('__new__');
    setDraftCat(dupCat);
    setDraftFields(dupFields);
    setBaselineSnap(snapshot({}, []));
    setShowTemplateModal(false);
    setSavedToast('');
  };

  const addField = (preset = null) => {
    const existsKey = preset && draftFields.some((f) => f.key === preset.key);
    if (existsKey) return;
    setDraftFields((prev) => [
      ...prev,
      {
        id: `cf_tmp_${Date.now()}_${prev.length}`,
        key: preset?.key || `field_${prev.length + 1}`,
        labelEn: preset?.label || '',
        labelMr: '',
        fieldType: preset?.fieldType || 'text',
        required: preset?.required ?? false,
        showOnCard: preset?.showOnCard ?? true,
        options: preset?.options ? preset.options.map((o) => ({ ...o })) : [],
        isCustomNew: !preset,
      },
    ]);
  };

  const updateField = (idx, patch) => {
    setDraftFields((prev) =>
      prev.map((f, i) => {
        if (i !== idx) return f;
        const next = { ...f, ...patch };
        if (patch.labelEn !== undefined && f.isCustomNew) {
          next.key = slugKey(patch.labelEn, `field_${idx + 1}`);
        }
        return next;
      })
    );
  };

  const moveField = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= draftFields.length) return;
    setDraftFields((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const removeField = (idx) => {
    setDraftFields((prev) => prev.filter((_, i) => i !== idx));
  };

  const autoSyncedCatIdsRef = useRef(new Set());

  useEffect(() => {
    db.categories.forEach((cat) => {
      if (cat.type === 'job_ad' || !cat.id || autoSyncedCatIdsRef.current.has(cat.id)) return;
      const existing = db.categoryFields.filter((f) => f.categoryId === cat.id);
      const existingSlots = normalizePhotoSlots(cat.photoSlots);
      const defaultSlots = getDefaultPhotoSlotsForService(cat);
      const needsFieldsSync = existing.length === 0 && getCanonicalFieldsForCategory(cat).length > 0;
      const needsSlotsSync = existingSlots.length === 0 && defaultSlots.length > 0;
      const needsRequiredPhotosSync = typeof cat.requiredPhotos !== 'number' || cat.requiredPhotos < 4;
      const needsMaxPhotosFix = Number(cat.maxPhotos || 0) < 4;

      if (!needsFieldsSync && !needsSlotsSync && !needsRequiredPhotosSync && !needsMaxPhotosFix) {
        autoSyncedCatIdsRef.current.add(cat.id);
        return;
      }

      autoSyncedCatIdsRef.current.add(cat.id);
      const fieldsPayload = needsFieldsSync
        ? getCanonicalFieldsForCategory(cat).map((f, idx) => ({
            id: `cf_${cat.id}_${f.key}`,
            key: f.key,
            fieldKey: f.key,
            labelEn: f.labelEn,
            labelMr: f.labelMr || '',
            placeholderEn: f.placeholderEn || '',
            fieldType: f.fieldType || 'text',
            required: Boolean(f.required),
            showOnCard: f.showOnCard !== false,
            options: Array.isArray(f.options) ? f.options.map((o) => ({ ...o })) : [],
            order: idx + 1,
          }))
        : existing;

      const nextSlots = needsSlotsSync ? defaultSlots : existingSlots;
      const nextRequiredPhotos = needsRequiredPhotosSync
        ? Math.max(4, getRequiredPhotoCount(cat))
        : cat.requiredPhotos;
      const nextMaxPhotos =
        nextSlots.length > 0
          ? nextSlots.length
          : Math.max(4, Number(cat.maxPhotos || 0), Number(nextRequiredPhotos || 4));
      const nextCat = {
        ...cat,
        requiredPhotos: nextRequiredPhotos,
        photoSlots: nextSlots,
        maxPhotos: nextMaxPhotos,
      };

      saveCategory(nextCat, fieldsPayload);
      if (cat.id === selectedId) {
        if (needsFieldsSync) {
          setDraftFields(fieldsPayload.map((f) => ({ ...f, isCustomNew: false })));
        }
        if (needsSlotsSync || needsRequiredPhotosSync) {
          setDraftCat((prev) => ({
            ...prev,
            requiredPhotos: nextRequiredPhotos,
            photoSlots: nextSlots,
            maxPhotos: nextCat.maxPhotos,
          }));
        }
      }
    });
  }, [db.categories, db.categoryFields, saveCategory, selectedId]);

  const draftPhotoSlots = useMemo(
    () => normalizePhotoSlots(draftCat.photoSlots),
    [draftCat.photoSlots]
  );

  const setPhotoSlots = (nextSlots) => {
    setDraftCat((prev) => ({
      ...prev,
      photoSlots: nextSlots,
      maxPhotos:
        nextSlots.length > 0
          ? nextSlots.length
          : Math.max(4, Number(prev.requiredPhotos || 0)),
    }));
  };

  const addPhotoSlot = () => {
    const nextIdx = draftPhotoSlots.length + 1;
    setPhotoSlots([
      ...draftPhotoSlots,
      {
        labelEn: `Photo ${nextIdx}`,
        labelMr: '',
        labelHi: '',
        required: true,
      },
    ]);
  };

  const updatePhotoSlot = (idx, patch) => {
    setPhotoSlots(
      draftPhotoSlots.map((slot, i) => (i === idx ? { ...slot, ...patch } : slot))
    );
  };

  const movePhotoSlot = (idx, dir) => {
    const next = [...draftPhotoSlots];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setPhotoSlots(next);
  };

  const removePhotoSlot = (idx) => {
    setPhotoSlots(draftPhotoSlots.filter((_, i) => i !== idx));
  };

  const handleSave = (overrideStatus) => {
    if (!draftCat.nameEn?.trim()) {
      setSavedToast('Please enter a category name first.');
      setTimeout(() => setSavedToast(''), 3500);
      return;
    }
    const statusToSave = overrideStatus || (isNew ? 'published' : draftCat.status || 'published');
    const cleanFields = draftFields
      .filter((f) => f.labelEn?.trim())
      .map(({ isCustomNew, ...rest }, idx) => ({
        ...rest,
        labelEn: rest.labelEn.trim(),
        key: rest.key || slugKey(rest.labelEn, `field_${idx + 1}`),
      }));
    const payload = {
      ...draftCat,
      nameEn: draftCat.nameEn.trim(),
      status: statusToSave,
      ...(draftCat.type !== 'job_ad' ? { requiredPhotos: getRequiredPhotoCount(draftCat) } : {}),
    };
    const savedId = saveCategory(payload, cleanFields);
    const updatedCat = { ...payload, id: savedId || payload.id };
    if (savedId && !draftCat.id) {
      setSelectedId(savedId);
    }
    setDraftCat(updatedCat);
    setDraftFields(cleanFields);
    setBaselineSnap(snapshot(updatedCat, cleanFields));
    setSavedToast(
      statusToSave === 'published'
        ? `Saved "${updatedCat.nameEn}" — live in app!`
        : `Saved "${updatedCat.nameEn}" as ${statusLabel(statusToSave)}.`
    );
    setTimeout(() => setSavedToast(''), 4000);
  };

  const handleToggleLive = () => {
    if (isNew || !draftCat.id) return;
    const nextStatus = draftCat.status === 'published' ? 'hidden' : 'published';
    toggleCategoryStatus(draftCat.id, nextStatus);
    setDraftCat((prev) => ({ ...prev, status: nextStatus }));
    setSavedToast(
      nextStatus === 'published'
        ? `"${draftCat.nameEn}" is now Live in the app.`
        : `"${draftCat.nameEn}" is now Hidden from the app.`
    );
    setTimeout(() => setSavedToast(''), 3500);
  };

  const handleConfirmDelete = () => {
    if (!confirmDeleteCat) return;
    const deletedName = confirmDeleteCat.nameEn;
    deleteCategory(confirmDeleteCat.id);
    const remaining = db.categories.filter((c) => c.id !== confirmDeleteCat.id);
    if (remaining[0]) {
      loadCategory(remaining[0]);
    } else {
      setSelectedId(null);
      setDraftCat({});
      setDraftFields([]);
      setBaselineSnap(snapshot({}, []));
    }
    setConfirmDeleteCat(null);
    setSavedToast(`Deleted "${deletedName}".`);
    setTimeout(() => setSavedToast(''), 3500);
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoError('');

    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
    if (!allowedTypes.includes(file.type)) {
      setLogoError('Please upload a PNG, SVG, WebP, or JPG image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setLogoError('Image is too large. Please choose a file under 2 MB (recommended ≤ 500 KB).');
      return;
    }

    if (file.type === 'image/svg+xml') {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        if (!result.startsWith('data:image/svg+xml')) {
          setLogoError('Could not read SVG file.');
          return;
        }
        setLogoMeta({ label: 'SVG Vector' });
        setDraftCat((prev) => ({ ...prev, iconUrl: result }));
      };
      reader.onerror = () => setLogoError('Failed to read the selected file.');
      reader.readAsDataURL(file);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const origW = img.naturalWidth || 0;
        const origH = img.naturalHeight || 0;
        if (origW < 64 || origH < 64) {
          setLogoError(`Image is too small (${origW}×${origH} px). Minimum is 128×128 px; 256×256 px recommended.`);
          URL.revokeObjectURL(objectUrl);
          return;
        }
        const targetSize = 256;
        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d');
        const scale = Math.min(targetSize / origW, targetSize / origH);
        const drawW = Math.round(origW * scale);
        const drawH = Math.round(origH * scale);
        const offsetX = Math.round((targetSize - drawW) / 2);
        const offsetY = Math.round((targetSize - drawH) / 2);
        ctx.clearRect(0, 0, targetSize, targetSize);
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        const dataUrl = canvas.toDataURL('image/png');
        setLogoMeta({ width: origW, height: origH });
        setLogoRawSrc(dataUrl);
        setDraftCat((prev) => ({ ...prev, iconUrl: dataUrl }));
      } catch {
        setLogoError('Could not process this image. Please try another PNG or JPG.');
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setLogoError('Could not load the selected image file.');
    };
    img.src = objectUrl;
  };

  const handleRemoveLogo = () => {
    setLogoError('');
    setLogoMeta(null);
    setLogoRawSrc('');
    setLogoAdjustOpen(false);
    setDraftCat((prev) => ({ ...prev, iconUrl: '' }));
  };

  const openLogoAdjust = () => {
    if (!draftCat.iconUrl) return;
    if (!logoRawSrc) {
      setLogoRawSrc(draftCat.iconUrl);
    }
    setLogoZoom(1);
    setLogoOffsetX(0);
    setLogoOffsetY(0);
    setLogoRotate(0);
    setLogoAdjustOpen(true);
  };

  const handleResetLogoAdjust = () => {
    setLogoZoom(1);
    setLogoOffsetX(0);
    setLogoOffsetY(0);
    setLogoRotate(0);
  };

  const handleLogoPointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    logoDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: logoOffsetX,
      originY: logoOffsetY,
    };
  };

  const handleLogoPointerMove = (e) => {
    if (!logoDragRef.current) return;
    const dx = e.clientX - logoDragRef.current.startX;
    const dy = e.clientY - logoDragRef.current.startY;
    // Preview box is 220px wide; map pixels to -100..100 offset range
    setLogoOffsetX(Math.max(-100, Math.min(100, Math.round(logoDragRef.current.originX + (dx / 220) * 200))));
    setLogoOffsetY(Math.max(-100, Math.min(100, Math.round(logoDragRef.current.originY + (dy / 220) * 200))));
  };

  const handleLogoPointerUp = () => {
    logoDragRef.current = null;
  };

  const handleApplyLogoAdjust = () => {
    const src = logoRawSrc || draftCat.iconUrl;
    if (!src) return;
    const img = new Image();
    img.onload = () => {
      try {
        const targetSize = 256;
        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, targetSize, targetSize);

        const origW = img.naturalWidth || targetSize;
        const origH = img.naturalHeight || targetSize;
        const baseScale = Math.min(targetSize / origW, targetSize / origH);
        const drawW = origW * baseScale;
        const drawH = origH * baseScale;
        const shiftX = (logoOffsetX / 200) * targetSize;
        const shiftY = (logoOffsetY / 200) * targetSize;

        ctx.save();
        ctx.translate(targetSize / 2 + shiftX, targetSize / 2 + shiftY);
        ctx.rotate((logoRotate * Math.PI) / 180);
        ctx.scale(logoZoom, logoZoom);
        ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();

        const dataUrl = canvas.toDataURL('image/png');
        setDraftCat((prev) => ({ ...prev, iconUrl: dataUrl }));
        setLogoMeta((prev) => prev || { width: origW, height: origH });
        setLogoAdjustOpen(false);
      } catch {
        setLogoError('Could not apply adjustment to this image.');
        setLogoAdjustOpen(false);
      }
    };
    img.onerror = () => {
      setLogoError('Could not load image for adjustment.');
      setLogoAdjustOpen(false);
    };
    img.src = src;
  };

  const statusPill = (status) => {
    if (status === 'published') return 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30';
    if (status === 'hidden') return 'bg-amber-500/15 text-amber-300 border-amber-400/30';
    return 'bg-white/10 text-slate-300 border-white/15';
  };

  const isErrorToast =
    savedToast.toLowerCase().startsWith('please ') ||
    savedToast.toLowerCase().startsWith('error ');

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          Select a service category to update its name, price, icon, or signup questions.
        </p>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={() => setShowPreviewMobile((v) => !v)}
            className="xl:hidden flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full bg-white/[0.06] border border-white/15 text-xs font-bold text-slate-200 hover:bg-white/10 min-h-[42px]"
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>{showPreviewMobile ? 'Hide Preview' : 'App Preview'}</span>
          </button>
          <button
            type="button"
            onClick={() => guardUnsaved(() => setShowTemplateModal(true))}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full coral-pill-glow text-white text-xs font-bold min-h-[42px]"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Add Category</span>
          </button>
        </div>
      </div>

      {/* Prominent Top Feedback Banner */}
      {savedToast && (
        <div
          role={isErrorToast ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-2 px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold border ${
            isErrorToast
              ? 'bg-rose-500/15 border-rose-400/40 text-rose-700 dark:text-rose-200'
              : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-800 dark:text-emerald-200'
          }`}
        >
          <span className="flex items-center gap-2">
            {isErrorToast ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{savedToast}</span>
          </span>
          <button type="button" onClick={() => setSavedToast('')} className="p-1 opacity-70 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main 3-Column Layout: List | Single-Screen Editor | Sticky Live Phone Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Categories List */}
        <div className="lg:col-span-3 min-w-0 glass-card rounded-[22px] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="font-heading font-bold text-sm text-white truncate">
              {sectionTab === 'wedding' ? 'Wedding & Events' : 'Home Services'} ({filteredCategories.length})
            </h2>
            {sectionCategories.length > 1 && (
              <button
                type="button"
                onClick={() => (reorderMode ? exitReorderMode() : enterReorderMode())}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition-colors shrink-0 ${
                  reorderMode
                    ? 'bg-amber-500/20 border-amber-400/40 text-amber-200 hover:bg-amber-500/30'
                    : 'bg-white/[0.06] border-white/15 text-slate-200 hover:bg-white/10'
                }`}
              >
                <ArrowUpDown className="w-3 h-3 shrink-0" />
                <span>{reorderMode ? 'Done' : 'Arrange'}</span>
              </button>
            )}
          </div>

          {reorderMode && (
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 space-y-2">
              <p className="text-[11px] text-amber-100 leading-snug">
                Drag cards or use arrows to arrange how they appear in the app.
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!isOrderDirty || savingOrder}
                  onClick={handleSaveOrder}
                  className="flex-1 px-3 py-1.5 rounded-full coral-pill-glow text-white text-[11px] font-bold disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {savingOrder ? 'Saving...' : 'Save Order'}
                </button>
                <button
                  type="button"
                  disabled={savingOrder}
                  onClick={exitReorderMode}
                  className="px-3 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/15 border border-white/15 text-slate-200 text-[11px] font-semibold disabled:opacity-45"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* 2 Side-by-Side Section Tabs matching Home Page */}
          <div role="tablist" aria-label="Service sections" className="grid grid-cols-2 gap-1.5">
            {[
              { id: 'home', label: 'Home', count: homeCategories.length },
              { id: 'wedding', label: 'Wedding', count: weddingCategories.length },
            ].map((tab) => {
              const isAct = sectionTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isAct}
                  onClick={() => {
                    if (sectionTab === tab.id) return;
                    const switchTab = () => {
                      exitReorderMode();
                      setSectionTab(tab.id);
                      const list = tab.id === 'wedding' ? weddingCategories : homeCategories;
                      if (list[0]) guardUnsaved(() => loadCategory(list[0]));
                    };
                    if (isOrderDirty) {
                      setPendingAction(() => switchTab);
                    } else {
                      switchTab();
                    }
                  }}
                  className={`px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-1.5 transition-colors ${
                    isAct
                      ? 'coral-pill-glow border-transparent text-white'
                      : 'bg-white/[0.04] border-white/10 text-slate-200 hover:bg-white/[0.08]'
                  }`}
                >
                  <span className="truncate">{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                      isAct ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {!reorderMode && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                className="w-full pl-8 pr-3 py-2 rounded-xl glass-input text-xs"
              />
            </div>
          )}

          <div className="space-y-1.5 max-h-[320px] lg:max-h-[68vh] overflow-y-auto thin-scroll pr-1">
            {filteredCategories.map((cat, idx) => {
              const active = !reorderMode && selectedId === cat.id;
              const fieldCount = db.categoryFields.filter((f) => f.categoryId === cat.id).length;
              const isDragging = draggedId === cat.id;
              const isDragOver = dragOverId === cat.id && draggedId !== cat.id;

              if (reorderMode) {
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
                      handleOrderDrop(cat.id);
                    }}
                    onDragEnd={() => {
                      setDraggedId(null);
                      setDragOverId(null);
                    }}
                    className={`w-full p-2 rounded-2xl border transition-all flex items-center gap-2 cursor-grab active:cursor-grabbing select-none ${
                      isDragging
                        ? 'opacity-45 bg-white/[0.08] border-amber-400/50'
                        : isDragOver
                        ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/50'
                        : 'bg-white/[0.05] border-white/10 text-slate-200 hover:bg-white/[0.09]'
                    }`}
                  >
                    <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="w-6 text-center text-[10px] font-extrabold text-amber-300 shrink-0">
                      #{idx + 1}
                    </span>
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0 border border-white/15 overflow-hidden"
                      style={{ backgroundColor: cat.iconUrl ? 'transparent' : cat.color || '#1B0642' }}
                    >
                      <CategoryIcon
                        name={cat.icon}
                        iconUrl={cat.iconUrl}
                        className={cat.iconUrl ? 'w-full h-full object-cover' : 'w-3.5 h-3.5'}
                      />
                    </div>
                    <p className="font-semibold text-xs truncate flex-1 min-w-0">{cat.nameEn}</p>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveOrderItem(idx, idx - 1)}
                        className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/15 text-slate-200 disabled:opacity-25 disabled:pointer-events-none"
                        aria-label={`Move ${cat.nameEn} up`}
                        title="Move up"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === filteredCategories.length - 1}
                        onClick={() => moveOrderItem(idx, idx + 1)}
                        className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/15 text-slate-200 disabled:opacity-25 disabled:pointer-events-none"
                        aria-label={`Move ${cat.nameEn} down`}
                        title="Move down"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    if (cat.id === selectedId) return;
                    guardUnsaved(() => loadCategory(cat));
                  }}
                  className={`w-full text-left p-2.5 rounded-2xl border transition-all flex items-center gap-2.5 ${
                    active
                      ? 'coral-pill-glow border-transparent text-white'
                      : 'bg-white/[0.04] border-white/10 text-slate-200 hover:bg-white/[0.08]'
                  }`}
                >
                  <span
                    className={`text-[10px] font-bold w-5 text-center shrink-0 ${
                      active ? 'text-white/85' : 'text-slate-400'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0 border border-white/15 overflow-hidden"
                    style={{ backgroundColor: cat.iconUrl ? 'transparent' : cat.color || '#1B0642' }}
                  >
                    <CategoryIcon
                      name={cat.icon}
                      iconUrl={cat.iconUrl}
                      className={cat.iconUrl ? 'w-full h-full object-cover' : 'w-4 h-4'}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-xs truncate">
                      {cat.nameEn}
                      {isWeddingEventsService(cat) && (
                        <span
                          className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[8px] font-bold uppercase ${
                            active ? 'bg-white/25 text-white' : 'bg-[#f8e4e6] text-[#7a1f3d]'
                          }`}
                        >
                          Wedding
                        </span>
                      )}
                    </p>
                    <p className={`text-[10px] truncate ${active ? 'text-white/80' : 'text-slate-400'}`}>
                      {fieldCount} Qs •{' '}
                      {cat.type === 'job_ad'
                        ? `₹${cat.pricePerDay || 100}/day`
                        : `₹${cat.subscriptionPrice ?? 199}/mo • ${getRequiredPhotoCount(cat)} photos`}
                    </p>
                  </div>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold border shrink-0 ${
                      active ? 'bg-black/25 text-white border-white/25' : statusPill(cat.status)
                    }`}
                  >
                    {statusLabel(cat.status)}
                  </span>
                </button>
              );
            })}
            {filteredCategories.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-6">No matching categories.</p>
            )}
          </div>
        </div>

        {/* Center: Simplified Single-Screen Editor */}
        <div className="lg:col-span-9 xl:col-span-6 min-w-0 glass-card rounded-[22px] p-4 sm:p-6 space-y-5 sm:space-y-6">
          {/* Header with Live Toggle & Quick Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 border border-white/15 overflow-hidden"
                style={{ backgroundColor: draftCat.iconUrl ? 'transparent' : draftCat.color || '#1B0642' }}
              >
                <CategoryIcon
                  name={draftCat.icon}
                  iconUrl={draftCat.iconUrl}
                  className={draftCat.iconUrl ? 'w-full h-full object-cover' : 'w-5 h-5'}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <h2 className="font-heading font-bold text-base text-white truncate max-w-full">
                    {draftCat.nameEn || 'New Category'}
                  </h2>
                  {isNew ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-300 border border-sky-400/30 shrink-0">
                      New
                    </span>
                  ) : (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${statusPill(draftCat.status)}`}>
                      {statusLabel(draftCat.status)}
                    </span>
                  )}
                  {isDirty && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-200 border border-amber-400/30 shrink-0">
                      Unsaved changes
                    </span>
                  )}
                </div>
              </div>
            </div>

            {!isNew && draftCat.id && (
              <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto shrink-0">
                {/* Simple Live in App Toggle */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={draftCat.status === 'published'}
                  onClick={handleToggleLive}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors min-h-[38px] ${
                    draftCat.status === 'published'
                      ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/25'
                      : 'bg-white/[0.05] border-white/15 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span
                    className={`w-7 h-4 rounded-full p-0.5 flex items-center transition-colors shrink-0 ${
                      draftCat.status === 'published' ? 'bg-emerald-500 justify-end' : 'bg-slate-600 justify-start'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full bg-white shadow" />
                  </span>
                  <span className="whitespace-nowrap">{draftCat.status === 'published' ? 'Live in App' : 'Hidden'}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => guardUnsaved(() => handleDuplicateTemplate(draftCat))}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 min-h-[38px] min-w-[38px]"
                    title="Make a copy of this category"
                    aria-label="Make a copy of this category"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Copy</span>
                  </button>

                  {draftCat.type !== 'job_ad' && (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteCat(draftCat)}
                      className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-xs font-semibold text-rose-300 min-h-[38px] min-w-[38px]"
                      title="Delete category"
                      aria-label="Delete category"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Inline Toast Banner */}
          {savedToast && (
            <div
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold border ${
                isErrorToast
                  ? 'bg-rose-500/15 border-rose-400/30 text-rose-200'
                  : 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200'
              }`}
            >
              {isErrorToast ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
              <span>{savedToast}</span>
            </div>
          )}

          {/* Section 1: Basic Info */}
          <section className="space-y-4 text-xs">
            <h3 className="font-heading font-bold text-sm text-white">1. Category Details</h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-300 mb-1.5">Category Name</label>
                <input
                  type="text"
                  value={draftCat.nameEn || ''}
                  onChange={(e) => setDraftCat({ ...draftCat, nameEn: e.target.value, nameMr: '' })}
                  placeholder="e.g. Plumber, Electrician, Tutor"
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm font-medium"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1.5">
                  {draftCat.type === 'job_ad' ? 'Price / Day (₹)' : 'Monthly Price (₹)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={draftCat.type === 'job_ad' ? draftCat.pricePerDay ?? 100 : draftCat.subscriptionPrice ?? 199}
                  onChange={(e) =>
                    draftCat.type === 'job_ad'
                      ? setDraftCat({ ...draftCat, pricePerDay: Number(e.target.value) })
                      : setDraftCat({ ...draftCat, subscriptionPrice: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm font-medium"
                />
              </div>

              {draftCat.type !== 'job_ad' && (
                <div>
                  <label className="block font-semibold text-slate-300 mb-1.5">
                    Required Photos
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    step={1}
                    value={getRequiredPhotoCount(draftCat)}
                    onChange={(e) => {
                      const n = Math.max(0, Math.min(20, Math.round(Number(e.target.value) || 0)));
                      setDraftCat({ ...draftCat, requiredPhotos: n });
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm font-medium"
                  />
                </div>
              )}

              <div className="sm:col-span-3">
                <label className="block font-semibold text-slate-300 mb-1.5">Short Description (shown to customers)</label>
                <input
                  type="text"
                  value={draftCat.descriptionEn || ''}
                  onChange={(e) => setDraftCat({ ...draftCat, descriptionEn: e.target.value, descriptionMr: '' })}
                  placeholder="Short summary of what this service includes"
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm"
                />
              </div>
            </div>

            {/* Visual Icon Grid Picker + Custom Logo Upload at the end */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block font-semibold text-slate-300">Pick an Icon</label>
                <span className="text-[11px] text-slate-400">
                  Custom logo: <strong className="text-slate-200">256 × 256 px</strong> (1:1 PNG/SVG/WebP/JPG)
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {AVAILABLE_ICON_NAMES.map((name) => {
                  const active = !draftCat.iconUrl && (draftCat.icon || 'Wrench') === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        setLogoError('');
                        setLogoMeta(null);
                        setDraftCat({ ...draftCat, icon: name, iconUrl: '' });
                      }}
                      title={name}
                      aria-label={`Select ${name} icon`}
                      aria-pressed={active}
                      className={`w-11 h-11 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
                        active
                          ? 'bg-[#9333EA] border-[#FFB800] text-white ring-2 ring-[#FFB800]/40'
                          : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <CategoryIcon name={name} className="w-4 h-4" />
                    </button>
                  );
                })}

                {/* Last slot: Upload custom logo */}
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  title="Upload custom logo (256×256 px recommended, 1:1 square)"
                  aria-label="Upload custom logo"
                  aria-pressed={Boolean(draftCat.iconUrl)}
                  className={`w-11 h-11 sm:w-9 sm:h-9 rounded-xl border border-dashed flex items-center justify-center transition-colors overflow-hidden shrink-0 ${
                    draftCat.iconUrl
                      ? 'bg-transparent border-solid border-[#FFB800] text-white ring-2 ring-[#FFB800]/40 p-0'
                      : 'bg-white/[0.04] border-amber-400/40 text-amber-300 hover:bg-amber-500/15 hover:border-amber-400'
                  }`}
                >
                  {draftCat.iconUrl ? (
                    <img src={draftCat.iconUrl} alt="Custom logo" className="w-full h-full object-cover" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                </button>
              </div>

              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleLogoUpload}
                className="sr-only"
              />

              {/* Dimension specs & active custom logo controls */}
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  {draftCat.iconUrl ? (
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-white/15 overflow-hidden bg-transparent">
                      <img src={draftCat.iconUrl} alt="Uploaded category logo" className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-white/[0.05] border border-dashed border-white/15 flex items-center justify-center shrink-0 text-amber-300">
                      <Upload className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0 text-[11px] leading-snug">
                    <p className="font-semibold text-slate-200">
                      {draftCat.iconUrl ? 'Custom logo uploaded' : 'Upload custom logo'}
                      {logoMeta?.width ? (
                        <span className="ml-1.5 text-emerald-300 font-normal">
                          (original {logoMeta.width} × {logoMeta.height} px → saved 256 × 256 px)
                        </span>
                      ) : logoMeta?.label ? (
                        <span className="ml-1.5 text-emerald-300 font-normal">({logoMeta.label})</span>
                      ) : null}
                    </p>
                    <p className="text-slate-400">
                      Recommended: <strong className="text-slate-300">256 × 256 px</strong> (1:1 square) • Min 128 × 128 px • PNG (transparent), SVG, WebP, or JPG • Max 500 KB
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {draftCat.iconUrl && (
                    <button
                      type="button"
                      onClick={openLogoAdjust}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-[11px] font-semibold text-amber-200 whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      Adjust
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-full bg-white/[0.07] hover:bg-white/15 border border-white/15 text-[11px] font-semibold text-slate-100 whitespace-nowrap"
                  >
                    {draftCat.iconUrl ? 'Change' : 'Upload Logo'}
                  </button>
                  {draftCat.iconUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      className="px-3 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-[11px] font-semibold text-rose-300 whitespace-nowrap"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {logoError && (
                <p role="alert" className="text-[11px] font-semibold text-rose-300 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{logoError}</span>
                </p>
              )}
            </div>

            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-white/[0.04] border border-white/10 font-semibold text-slate-200">
              <input
                type="checkbox"
                checked
                disabled
                className="accent-[#9333EA] w-4 h-4"
              />
              <span>Aadhaar Card Upload is mandatory for all services</span>
            </label>
          </section>

          {/* Section 2: Signup Questions */}
          <section className="space-y-3.5 text-xs border-t border-white/10 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading font-bold text-sm text-white">
                  2. Extra Signup Questions ({draftFields.length})
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Name, Mobile, Photo &amp; Address are already asked automatically.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => addField()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#9333EA]/25 hover:bg-[#9333EA]/35 border border-[#9333EA]/40 text-[#F5D0FE] font-bold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Question
                </button>
              </div>
            </div>

            {/* Quick Add Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-400 mr-1">Quick add:</span>
              {QUICK_FIELD_PRESETS.map((preset) => {
                const alreadyAdded = draftFields.some((f) => f.key === preset.key);
                return (
                  <button
                    key={preset.key}
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => addField(preset)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-semibold transition-colors ${
                      alreadyAdded
                        ? 'bg-emerald-500/10 border-emerald-400/25 text-emerald-300/80 cursor-default'
                        : 'bg-white/[0.06] hover:bg-white/10 border-white/10 text-slate-200'
                    }`}
                  >
                    {alreadyAdded ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Question Cards */}
            <div className="space-y-2.5">
              {draftFields.map((field, idx) => (
                <div
                  key={field.id}
                  className="p-3 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-6 flex items-center gap-2 min-w-0">
                      <span className="text-[11px] font-bold text-slate-400 w-5 shrink-0 text-center">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={field.labelEn}
                        onChange={(e) => updateField(idx, { labelEn: e.target.value, labelMr: '' })}
                        placeholder="Question (e.g. Years of Experience)"
                        className="w-full min-w-0 px-3 py-2 rounded-lg glass-input font-medium"
                      />
                    </div>
                    <div className="sm:col-span-6 flex items-center gap-2 min-w-0">
                      <ThemedSelect
                        size="sm"
                        className="flex-1 min-w-0"
                        value={field.fieldType}
                        onChange={(val) => updateField(idx, { fieldType: val })}
                        options={FIELD_TYPES.map((ft) => ({ value: ft.value, label: ft.label }))}
                      />
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveField(idx, -1)}
                          className="p-2 sm:p-1.5 rounded-lg bg-white/[0.04] sm:bg-transparent text-slate-300 hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none"
                          aria-label="Move question up"
                          title="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draftFields.length - 1}
                          onClick={() => moveField(idx, 1)}
                          className="p-2 sm:p-1.5 rounded-lg bg-white/[0.04] sm:bg-transparent text-slate-300 hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none"
                          aria-label="Move question down"
                          title="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeField(idx)}
                          className="p-2 sm:p-1.5 rounded-lg bg-rose-500/10 sm:bg-transparent text-rose-400 hover:bg-rose-500/20"
                          aria-label="Remove question"
                          title="Remove question"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Dropdown choices editor */}
                  {field.fieldType === 'dropdown' && (
                    <div className="pl-0 sm:pl-7 space-y-1.5">
                      <label className="block text-[11px] font-semibold text-amber-200">
                        Dropdown Choices (separate with commas)
                      </label>
                      <input
                        type="text"
                        value={optionsToText(field.options)}
                        onChange={(e) => updateField(idx, { options: textToOptions(e.target.value) })}
                        placeholder="e.g. Morning, Afternoon, Evening"
                        className="w-full px-3 py-1.5 rounded-lg glass-input text-xs"
                      />
                      {(field.options || []).length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {field.options.map((opt, oi) => (
                            <span
                              key={oi}
                              className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/25 text-[10px] text-amber-100 font-medium"
                            >
                              {typeof opt === 'string' ? opt : opt?.en}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Friendly switches */}
                  <div className="pl-0 sm:pl-7 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-[11px]">
                    <label className="inline-flex items-center gap-1.5 font-medium text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!field.required}
                        onChange={(e) => updateField(idx, { required: e.target.checked })}
                        className="accent-[#9333EA]"
                      />
                      <span>Required to fill</span>
                    </label>
                    <label
                      className="inline-flex items-center gap-1.5 font-medium text-slate-200 cursor-pointer"
                      title="Show this answer on the customer-facing listing card"
                    >
                      <input
                        type="checkbox"
                        checked={!!field.showOnCard}
                        onChange={(e) => updateField(idx, { showOnCard: e.target.checked })}
                        className="accent-[#9333EA]"
                      />
                      <span>Show to customers</span>
                    </label>
                  </div>
                </div>
              ))}

              {draftFields.length === 0 && (
                <p className="text-center text-slate-400 py-6 border border-dashed border-white/10 rounded-2xl">
                  No extra questions yet. Tap a Quick Add button above or click <strong>Add Question</strong>.
                </p>
              )}
            </div>
          </section>

          {/* Section 3: Labeled Compulsory Photo Slots */}
          <section className="space-y-3.5 text-xs border-t border-white/10 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading font-bold text-sm text-white flex items-center gap-2">
                  <Camera className="w-4 h-4 text-[#FFB800]" />
                  <span>3. Labeled Photo Slots ({draftPhotoSlots.length})</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-bold text-slate-200">
                    maxPhotos: {draftPhotoSlots.length > 0 ? draftPhotoSlots.length : Math.max(4, getRequiredPhotoCount(draftCat))}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Each slot shows its EN / MR / HI label below the photo upload box in the app and during admin review.
                </p>
              </div>
              <button
                type="button"
                onClick={addPhotoSlot}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#9333EA]/25 hover:bg-[#9333EA]/35 border border-[#9333EA]/40 text-[#F5D0FE] font-bold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Photo Slot
              </button>
            </div>

            <div className="space-y-2.5">
              {draftPhotoSlots.map((slot, idx) => (
                <div
                  key={`photo-slot-${idx}`}
                  className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-200 text-[11px]">
                      Slot #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updatePhotoSlot(idx, { required: !slot.required })}
                        className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition-colors ${
                          slot.required
                            ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                            : 'bg-white/[0.06] border-white/15 text-slate-300'
                        }`}
                      >
                        {slot.required ? 'Required' : 'Optional'}
                      </button>
                      <button
                        type="button"
                        onClick={() => movePhotoSlot(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/10 text-slate-300 disabled:opacity-35"
                        aria-label={`Move photo slot ${idx + 1} up`}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => movePhotoSlot(idx, 1)}
                        disabled={idx === draftPhotoSlots.length - 1}
                        className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/10 text-slate-300 disabled:opacity-35"
                        aria-label={`Move photo slot ${idx + 1} down`}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removePhotoSlot(idx)}
                        className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15"
                        aria-label={`Delete photo slot ${idx + 1}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={slot.labelEn}
                      onChange={(e) => updatePhotoSlot(idx, { labelEn: e.target.value })}
                      placeholder="English label (e.g. Car Front)"
                      className="px-3 py-2 rounded-xl glass-input"
                    />
                    <input
                      type="text"
                      value={slot.labelMr}
                      onChange={(e) => updatePhotoSlot(idx, { labelMr: e.target.value })}
                      placeholder="Marathi label (मराठी)"
                      className="px-3 py-2 rounded-xl glass-input"
                    />
                    <input
                      type="text"
                      value={slot.labelHi}
                      onChange={(e) => updatePhotoSlot(idx, { labelHi: e.target.value })}
                      placeholder="Hindi label (हिंदी)"
                      className="px-3 py-2 rounded-xl glass-input"
                    />
                  </div>
                </div>
              ))}

              {draftPhotoSlots.length === 0 && (
                <p className="text-center text-slate-400 py-5 border border-dashed border-white/10 rounded-2xl">
                  No custom photo slots configured. Click <strong>Add Photo Slot</strong> to define labeled upload slots.
                </p>
              )}
            </div>
          </section>

          {/* Clean Save Footer */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-white/10">
            <span className="text-[11px] font-medium text-slate-400 text-center sm:text-left">
              {isDirty ? (
                <span className="text-amber-300 font-semibold">You have unsaved changes</span>
              ) : isNew ? (
                'Fill in details and publish when ready'
              ) : (
                'All changes saved'
              )}
            </span>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
              {isNew && (
                <button
                  type="button"
                  onClick={() => handleSave('draft')}
                  className="px-4 py-2.5 rounded-full border border-white/20 text-xs font-bold text-slate-200 hover:bg-white/10 min-h-[42px]"
                >
                  Save as Draft
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSave(isNew ? 'published' : draftCat.status)}
                disabled={!isDirty && !isNew}
                className="px-5 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 disabled:hover:bg-emerald-500 text-slate-950 text-xs font-bold shadow-sm transition-all min-h-[42px]"
              >
                {isNew ? 'Save & Publish' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Sticky Live App Preview (always visible on xl, toggled full-width below on smaller screens) */}
        <div
          className={`${
            showPreviewMobile ? 'block' : 'hidden'
          } xl:block lg:col-span-12 xl:col-span-3 min-w-0 xl:sticky xl:top-20 glass-card rounded-[22px] p-4 space-y-3`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FFB800]">
              <Smartphone className="w-3.5 h-3.5" /> Live Preview
            </span>
            <div className="inline-flex rounded-full bg-white/10 p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => setPreviewTab('form')}
                className={`px-2.5 py-1 rounded-full font-semibold ${
                  previewTab === 'form' ? 'coral-pill-glow text-white' : 'text-slate-300'
                }`}
              >
                Form
              </button>
              <button
                type="button"
                onClick={() => setPreviewTab('card')}
                className={`px-2.5 py-1 rounded-full font-semibold ${
                  previewTab === 'card' ? 'coral-pill-glow text-white' : 'text-slate-300'
                }`}
              >
                Listing
              </button>
            </div>
          </div>

          <div className="rounded-[24px] bg-[#FAF7FF] text-[#1B0642] p-3.5 space-y-2.5 shadow-xl">
            {previewTab === 'form' ? (
              <>
                <div className="flex items-center gap-2 border-b border-[#1B0642]/10 pb-2">
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0 overflow-hidden"
                    style={{ backgroundColor: draftCat.iconUrl ? 'transparent' : draftCat.color || '#1B0642' }}
                  >
                    <CategoryIcon
                      name={draftCat.icon}
                      iconUrl={draftCat.iconUrl}
                      className={draftCat.iconUrl ? 'w-full h-full object-cover' : 'w-4 h-4'}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-heading font-bold text-xs truncate">
                      Join as {draftCat.nameEn || 'Service'}
                    </p>
                    <p className="text-[9px] text-[#1B0642]/60">Auto-translated to Marathi</p>
                  </div>
                </div>

                <p className="text-[9px] font-bold uppercase text-[#1B0642]/50">Always Asked</p>
                <div className="grid grid-cols-2 gap-1 text-[10px]">
                  <span className="px-2 py-1 rounded-lg bg-white border border-[#1B0642]/10 truncate">Full Name *</span>
                  <span className="px-2 py-1 rounded-lg bg-white border border-[#1B0642]/10 truncate">Mobile No *</span>
                  <span className="px-2 py-1 rounded-lg bg-white border border-[#1B0642]/10 truncate">Photo *</span>
                  <span className="px-2 py-1 rounded-lg bg-white border border-[#1B0642]/10 truncate">Address *</span>
                </div>

                {draftFields.length > 0 && (
                  <>
                    <p className="text-[9px] font-bold uppercase text-[#1B0642]/50 pt-1">Extra Questions</p>
                    <div className="space-y-1">
                      {draftFields.map((f) => (
                        <div
                          key={f.id}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[#1B0642]/15 text-[11px] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate font-medium">
                              {f.labelEn || 'Untitled'} {f.required && <span className="text-rose-500">*</span>}
                            </span>
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#1B0642]/10 font-semibold shrink-0">
                              {FIELD_TYPES.find((t) => t.value === f.fieldType)?.label.split(' ')[0] || f.fieldType}
                            </span>
                          </div>
                          {f.fieldType === 'dropdown' && (f.options || []).length > 0 && (
                            <p className="text-[9px] text-[#1B0642]/55 truncate">
                              Choices: {optionsToText(f.options)}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {draftCat.aadhaarRequired && (
                  <div className="p-2 rounded-lg bg-[#10B981]/15 border border-[#10B981]/30 text-[10px] font-semibold text-[#059669]">
                    + Aadhaar Card Upload
                  </div>
                )}

                <div className="pt-1">
                  <div className="w-full py-2 rounded-full bg-[#E11D84] text-[#1B0642] font-bold text-[11px] text-center">
                    {draftCat.type === 'job_ad'
                      ? `Pay ₹${draftCat.pricePerDay ?? 100}/day`
                      : `Subscribe ₹${draftCat.subscriptionPrice ?? 199}/mo`}
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-2.5">
                <p className="text-[10px] font-semibold text-[#1B0642]/60">
                  Customer Listing ({draftCat.nameEn || 'Service'})
                </p>
                <div className="p-3 rounded-2xl bg-white border border-[#10B981]/40 shadow-sm space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-heading font-bold text-xs truncate">Sample Provider</p>
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold text-[#059669] bg-[#10B981]/15 px-1.5 py-0.5 rounded-full">
                        <ShieldCheck className="w-2.5 h-2.5" /> Verified
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#10B981] text-white text-[10px] font-bold inline-flex items-center gap-1 shrink-0">
                      <Phone className="w-2.5 h-2.5" /> Call
                    </span>
                  </div>
                  <div className="space-y-1 text-[11px] text-[#1B0642]/75 pt-2 border-t border-[#1B0642]/10">
                    {draftFields
                      .filter((f) => f.showOnCard)
                      .map((f) => (
                        <p key={f.id} className="truncate">
                          <strong>{f.labelEn || 'Field'}:</strong>{' '}
                          {f.fieldType === 'dropdown' && f.options?.[0]?.en
                            ? f.options[0].en
                            : 'Sample'}
                        </p>
                      ))}
                    <p>
                      <strong>Address:</strong> Sangli
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Starter Template Picker Modal */}
      {showTemplateModal && createPortal(
        <div
          ref={templateDialogRef}
          className="fixed inset-0 flex items-center justify-center p-3 sm:p-4"
          style={{
            zIndex: 9999,
            backgroundColor: 'rgba(18, 6, 16, 0.72)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="template-modal-title"
          onClick={() => setShowTemplateModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto thin-scroll rounded-[22px] sm:rounded-[24px] bg-white dark:bg-[#230b1d] border border-[#dfd5e1] dark:border-white/15 shadow-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="template-modal-title" className="font-heading font-bold text-lg text-white">
                  Choose a Starting Template
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Pick the closest match — you can change the name, price, icon, and questions right after.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTemplateModal(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {STARTER_TEMPLATES.map((tpl) => {
                const Icon = tpl.IconComponent;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => startFromTemplate(tpl)}
                    className="text-left p-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 hover:border-amber-400/40 transition-all flex items-start gap-3"
                  >
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: tpl.color }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-white">{tpl.title}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{tpl.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => startFromTemplate(null)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200"
              >
                <Sparkles className="w-3.5 h-3.5" /> Start from Blank
              </button>
              {!isNew && draftCat.id && (
                <button
                  type="button"
                  onClick={() => handleDuplicateTemplate(draftCat)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy &ldquo;{draftCat.nameEn}&rdquo;
                </button>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Unsaved Changes Confirmation Dialog */}
      {pendingAction && createPortal(
        <div
          ref={unsavedDialogRef}
          className="fixed inset-0 flex items-center justify-center p-3 sm:p-4"
          style={{
            zIndex: 9999,
            backgroundColor: 'rgba(18, 6, 16, 0.72)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="unsaved-modal-title"
          onClick={() => setPendingAction(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto thin-scroll rounded-[22px] bg-white dark:bg-[#230b1d] border border-[#dfd5e1] dark:border-white/15 shadow-2xl p-5 sm:p-6 space-y-4"
          >
            <h3 id="unsaved-modal-title" className="font-heading font-bold text-lg text-white">
              Unsaved changes
            </h3>
            <p className="text-xs sm:text-sm text-slate-300">
              You have unsaved edits in <strong className="text-white">{draftCat.nameEn || 'this category'}</strong>.
              If you leave now, those changes will be lost.
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-full border border-white/15 text-xs font-bold text-slate-200 hover:bg-white/10"
              >
                Stay &amp; Save
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = pendingAction;
                  setPendingAction(null);
                  fn();
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
              >
                Discard Changes
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Delete Confirmation Dialog */}
      {confirmDeleteCat && createPortal(
        <div
          ref={deleteDialogRef}
          className="fixed inset-0 flex items-center justify-center p-3 sm:p-4"
          style={{
            zIndex: 9999,
            backgroundColor: 'rgba(18, 6, 16, 0.72)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-cat-title"
          onClick={() => setConfirmDeleteCat(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto thin-scroll rounded-[22px] bg-white dark:bg-[#230b1d] border border-[#dfd5e1] dark:border-white/15 shadow-2xl p-5 sm:p-6 space-y-4"
          >
            <h3 id="delete-cat-title" className="font-heading font-bold text-lg text-white">
              Delete &ldquo;{confirmDeleteCat.nameEn}&rdquo;?
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              This removes the category and its{' '}
              <strong className="text-white">
                {db.categoryFields.filter((f) => f.categoryId === confirmDeleteCat.id).length}
              </strong>{' '}
              custom questions from the app.{' '}
              {db.providers.filter((p) => p.categoryId === confirmDeleteCat.id).length > 0 && (
                <span className="text-rose-300 font-semibold">
                  ({db.providers.filter((p) => p.categoryId === confirmDeleteCat.id).length} existing provider record(s)
                  currently reference this category.)
                </span>
              )}
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteCat(null)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-full border border-white/15 text-xs font-bold text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Adjust Custom Logo Modal */}
      {logoAdjustOpen && (logoRawSrc || draftCat.iconUrl) && createPortal(
        <div
          ref={logoAdjustDialogRef}
          className="fixed inset-0 flex items-center justify-center p-3 sm:p-4"
          style={{
            zIndex: 9999,
            backgroundColor: 'rgba(18, 6, 16, 0.72)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="adjust-logo-title"
          onClick={() => setLogoAdjustOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto thin-scroll rounded-[22px] bg-white dark:bg-[#230b1d] border border-[#dfd5e1] dark:border-white/15 shadow-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="adjust-logo-title" className="font-heading font-bold text-lg text-white">
                  Adjust Logo
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Drag the image or use the sliders below. Saved at 256 × 256 px.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLogoAdjustOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Interactive Preview Stage */}
            <div className="flex flex-col items-center gap-2">
              <div
                onPointerDown={handleLogoPointerDown}
                onPointerMove={handleLogoPointerMove}
                onPointerUp={handleLogoPointerUp}
                onPointerCancel={handleLogoPointerUp}
                className="relative w-[220px] h-[220px] rounded-[28px] border border-white/20 overflow-hidden cursor-grab active:cursor-grabbing touch-none select-none shadow-2xl flex items-center justify-center"
                style={{ backgroundColor: draftCat.color || '#1B0642' }}
              >
                <img
                  src={logoRawSrc || draftCat.iconUrl}
                  alt="Adjust logo preview"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                  style={{
                    transform: `translate(${logoOffsetX / 2}%, ${logoOffsetY / 2}%) rotate(${logoRotate}deg) scale(${logoZoom})`,
                    transformOrigin: 'center center',
                  }}
                />
                {/* Subtle guide frame */}
                <div
                  aria-hidden="true"
                  className="absolute inset-4 rounded-2xl border border-dashed border-white/30 pointer-events-none"
                />
              </div>
              <span className="text-[11px] text-slate-400">Drag inside the box to reposition</span>
            </div>

            {/* Sliders */}
            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <div className="flex items-center justify-between text-slate-200 font-semibold">
                  <span>Zoom</span>
                  <span className="text-amber-300 font-mono">{Math.round(logoZoom * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="3"
                  step="0.05"
                  value={logoZoom}
                  onChange={(e) => setLogoZoom(Number(e.target.value))}
                  className="w-full accent-[#F59E0B]"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <div className="flex items-center justify-between text-slate-300 font-medium">
                    <span>Left / Right</span>
                    <span className="font-mono text-[11px]">{logoOffsetX}</span>
                  </div>
                  <input
                    type="range"
                    min="-100"
                    max="100"
                    step="1"
                    value={logoOffsetX}
                    onChange={(e) => setLogoOffsetX(Number(e.target.value))}
                    className="w-full accent-[#9333EA]"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex items-center justify-between text-slate-300 font-medium">
                    <span>Up / Down</span>
                    <span className="font-mono text-[11px]">{logoOffsetY}</span>
                  </div>
                  <input
                    type="range"
                    min="-100"
                    max="100"
                    step="1"
                    value={logoOffsetY}
                    onChange={(e) => setLogoOffsetY(Number(e.target.value))}
                    className="w-full accent-[#9333EA]"
                  />
                </label>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setLogoRotate((r) => (r + 90) % 360)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/12 border border-white/15 text-[11px] font-semibold text-slate-200"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  Rotate 90° ({logoRotate}°)
                </button>
                <button
                  type="button"
                  onClick={handleResetLogoAdjust}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/12 border border-white/15 text-[11px] font-semibold text-slate-200"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setLogoAdjustOpen(false)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-full border border-white/15 text-xs font-bold text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyLogoAdjust}
                className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
              >
                Apply Adjustment
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
