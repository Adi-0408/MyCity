/**
 * Shared helpers to resolve a provider's category, location, and dynamic answers
 * across both Admin/Seed schema (`cat_*`, `loc_*`, `answers`) and mobile APK
 * schema (unprefixed slugs like `electrician`, `districtId`, `extraFields`).
 */

export function resolveProviderCategory(categories = [], provider = {}) {
  const rawId = String(provider.categoryId || provider.serviceCategoryId || '').trim();
  const norm = rawId.toLowerCase();
  const rawName = String(provider.categoryNameEn || provider.categoryName || '').trim().toLowerCase();

  const category =
    categories.find(
      (c) =>
        c.id === rawId ||
        (norm &&
          (c.id?.toLowerCase() === norm ||
            c.id?.toLowerCase() === `cat_${norm}` ||
            c.slug?.toLowerCase() === norm ||
            c.nameEn?.toLowerCase() === norm)) ||
        (rawName && c.nameEn?.toLowerCase() === rawName)
    ) || null;

  const categoryLabel =
    category?.nameEn || provider.categoryNameEn || provider.categoryName || 'Removed Category';

  return { category, categoryLabel };
}

export function resolveProviderTown(locations = [], provider = {}) {
  const rawTown = String(provider.townId || '').trim();
  const normTown = rawTown.toLowerCase();
  const rawDistrict = String(provider.districtId || '').trim();
  const rawName = String(provider.townNameEn || provider.address || '').trim().toLowerCase();

  const town =
    (rawTown &&
      locations.find(
        (l) =>
          l.id === rawTown ||
          l.id?.toLowerCase() === normTown ||
          l.id?.toLowerCase() === `loc_${normTown}` ||
          l.slug?.toLowerCase() === normTown
      )) ||
    (rawName &&
      locations.find(
        (l) => l.nameEn?.toLowerCase() === rawName || l.slug?.toLowerCase() === rawName
      )) ||
    (rawDistrict && locations.find((l) => l.id === rawDistrict)) ||
    null;

  const townLabel = town?.nameEn || provider.townNameEn || provider.address || '—';

  return { town, townLabel };
}

export function getProviderAnswers(provider = {}) {
  if (provider.answers && Object.keys(provider.answers).length > 0) {
    return provider.answers;
  }
  if (provider.extraFields && Object.keys(provider.extraFields).length > 0) {
    return provider.extraFields;
  }
  return {};
}
