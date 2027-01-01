import { describe, expect, it } from 'vitest';
import type { ServiceCategory } from '@/types/models';

function sortAndFilterServices(items: ServiceCategory[]): ServiceCategory[] {
  return items
    .filter((s) => {
      if (s.isActive === false) return false;
      if (s.status && !['published', 'active', 'live'].includes(s.status.toLowerCase())) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const diff = (a.order ?? a.sortOrder ?? 999) - (b.order ?? b.sortOrder ?? 999);
      if (diff !== 0) return diff;
      return String(a.nameEn || '').localeCompare(String(b.nameEn || ''));
    });
}

describe('service card ordering', () => {
  it('sorts ascending by order and falls back to sortOrder', () => {
    const items: ServiceCategory[] = [
      { id: 'c', nameEn: 'Carpenter', order: 3 },
      { id: 'a', nameEn: 'Electrician', sortOrder: 1 },
      { id: 'b', nameEn: 'Plumber', order: 2 },
    ];
    expect(sortAndFilterServices(items).map((x) => x.id)).toEqual(['a', 'b', 'c']);
  });

  it('defaults missing order/sortOrder to 999 and tie-breaks alphabetically by nameEn', () => {
    const items: ServiceCategory[] = [
      { id: 'z', nameEn: 'Solar' },
      { id: 'm', nameEn: 'AC Repair' },
      { id: 'a', nameEn: 'Painter', order: 1 },
      { id: 'b', nameEn: 'Plumber', order: 1 },
    ];
    expect(sortAndFilterServices(items).map((x) => x.nameEn)).toEqual([
      'Painter',
      'Plumber',
      'AC Repair',
      'Solar',
    ]);
  });

  it('filters out hidden, draft, and inactive cards', () => {
    const items: ServiceCategory[] = [
      { id: '1', nameEn: 'Live', status: 'published', order: 1 },
      { id: '2', nameEn: 'Hidden', status: 'hidden', order: 2 },
      { id: '3', nameEn: 'Draft', status: 'draft', order: 3 },
      { id: '4', nameEn: 'Inactive', status: 'published', isActive: false, order: 4 },
      { id: '5', nameEn: 'Active', status: 'active', order: 5 },
    ];
    expect(sortAndFilterServices(items).map((x) => x.id)).toEqual(['1', '5']);
  });
});
