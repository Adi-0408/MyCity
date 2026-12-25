import { describe, expect, it } from 'vitest';
import {
  calculateAdPricing,
  getServiceRegistrationPrice,
  isFreeServiceRegistration,
} from '../src/lib/pricingUtils';
import {
  DEFAULT_FILTERS,
  extractProviderKm,
  extractProviderPrice,
  filterAndSortProviders,
  filterLiveAds,
  filterServices,
} from '../src/lib/searchFilterUtils';
import type { JobAdRecord, ProviderRecord, ServiceCategory } from '../src/types/models';

describe('Per-service pricing & ad pricing math', () => {
  it('reads subscriptionPrice strictly from the service document (0/missing = FREE)', () => {
    expect(getServiceRegistrationPrice({ id: 'a', nameEn: 'Free Svc' })).toBe(0);
    expect(isFreeServiceRegistration({ id: 'a', nameEn: 'Free Svc', subscriptionPrice: 0 })).toBe(true);
    expect(getServiceRegistrationPrice({ id: 'b', nameEn: 'Paid Svc', subscriptionPrice: 299 })).toBe(299);
    expect(isFreeServiceRegistration({ id: 'b', nameEn: 'Paid Svc', subscriptionPrice: 299 })).toBe(false);
  });

  it('computes live ad pricing matching Admin PaymentsModule formula', () => {
    const res = calculateAdPricing(5, { adDailyRate: 100, adDurationDays: 1, gstRate: 14 });
    expect(res.baseAmount).toBe(500);
    expect(res.gstAmount).toBe(70);
    expect(res.totalAmount).toBe(570);

    const bundled = calculateAdPricing(2, { adDailyRate: 500, adDurationDays: 5, gstRate: 18 });
    expect(bundled.effectivePerDay).toBe(100);
    expect(bundled.baseAmount).toBe(200);
    expect(bundled.gstAmount).toBe(36);
    expect(bundled.totalAmount).toBe(236);
  });
});

describe('Search filter & APK price/km extraction utils', () => {
  const services: ServiceCategory[] = [
    { id: 'srv_plumb', nameEn: 'Plumber', nameMr: 'प्लंबर', subscriptionPrice: 0 },
    { id: 'srv_elec', nameEn: 'Electrician', nameMr: 'इलेक्ट्रिशियन', subscriptionPrice: 199 },
    { id: 'srv_jobs', nameEn: 'Jobs', type: 'job_ad' },
  ];

  const providers: ProviderRecord[] = [
    {
      id: 'p1',
      userId: 'u1',
      categoryId: 'srv_plumb',
      name: 'Ramesh',
      phone: '9876543210',
      extraFields: { visiting_charge: '₹400', radius_km: '12 km' },
    },
    {
      id: 'p2',
      userId: 'u2',
      categoryId: 'srv_plumb',
      name: 'Suresh',
      phone: '9876543211',
      extraFields: { price: 250, distance: 5 },
    },
  ];

  it('extracts numeric price and km from extraFields', () => {
    expect(extractProviderPrice(providers[0])).toBe(400);
    expect(extractProviderKm(providers[0])).toBe(12);
    expect(extractProviderPrice(providers[1])).toBe(250);
    expect(extractProviderKm(providers[1])).toBe(5);
  });

  it('filters services strictly by selectedServiceIds when scope=services', () => {
    const out = filterServices(services, {
      ...DEFAULT_FILTERS,
      scope: 'services',
      selectedServiceIds: ['srv_elec'],
    });
    expect(out.map((s) => s.id)).toEqual(['srv_elec']);
  });

  it('sorts and filters providers by price and max km', () => {
    const sorted = filterAndSortProviders(providers, {
      ...DEFAULT_FILTERS,
      sort: 'price_asc',
      maxKm: 10,
    });
    expect(sorted.map((p) => p.id)).toEqual(['p2']);
  });

  it('excludes pending_approval, rejected, inactive, and expired ads', () => {
    const ads: JobAdRecord[] = [
      { id: '1', userId: 'u', companyName: 'Pending Co', phone: '9876543210', status: 'pending_approval', isActive: false },
      { id: '2', userId: 'u', companyName: 'Rejected Co', phone: '9876543210', status: 'rejected', isActive: false },
      { id: '3', userId: 'u', companyName: 'Expired Co', phone: '9876543210', status: 'live', isActive: true, endDate: '2020-01-01' },
      { id: '4', userId: 'u', companyName: 'Live Co', phone: '9876543210', status: 'live', isActive: true, endDate: '2099-12-31' },
    ];
    expect(filterLiveAds(ads, DEFAULT_FILTERS).map((a) => a.id)).toEqual(['4']);
  });
});
