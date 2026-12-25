import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { useAppStore } from '../src/store/useAppStore';
import { CallsPage } from '../src/pages/app/CallsPage';
import type { BookingRecord } from '../src/types/models';

const mockOutgoing: BookingRecord[] = [
  {
    id: 'call_out_1',
    customerUid: 'cust_1',
    customerName: 'Rohan',
    customerPhone: '9876543210',
    providerId: 'prv_1',
    providerUid: 'prov_1',
    providerName: 'Ramesh Plumber',
    providerPhone: '9988776655',
    categoryId: 'srv_plumber',
    categoryName: 'Plumber',
    city: 'Sangli',
    scheduledDate: '2026-12-25',
    scheduledSlot: 'Direct Call',
    issueNote: 'Initiated direct phone call',
    bookingType: 'call',
    status: 'called',
    createdAt: '2026-12-25T06:30:00.000Z',
  },
];

const mockIncoming: BookingRecord[] = [
  {
    id: 'call_in_1',
    customerUid: 'cust_2',
    customerName: 'Sneha Patil',
    customerPhone: '9123456789',
    providerId: 'prv_1',
    providerUid: 'prov_1',
    providerName: 'Ramesh Plumber',
    providerPhone: '9988776655',
    categoryId: 'srv_plumber',
    categoryName: 'Plumber',
    city: 'Miraj',
    scheduledDate: '2026-12-25',
    scheduledSlot: 'Direct Call',
    issueNote: 'Initiated direct phone call',
    bookingType: 'call',
    status: 'called',
    createdAt: '2026-12-25T06:45:00.000Z',
  },
];

vi.mock('../src/data/repositories/bookingRepo', () => ({
  subscribeCallsByRole: vi.fn((mode: 'customer' | 'provider', _uid: string, onUpdate: (items: BookingRecord[]) => void) => {
    onUpdate(mode === 'provider' ? mockIncoming : mockOutgoing);
    return () => {};
  }),
  logProviderCall: vi.fn(async () => {}),
}));

vi.mock('../src/data/repositories/providerRepo', () => ({
  fetchProvidersByUser: vi.fn(async (uid: string) =>
    uid === 'prov_1'
      ? [{ id: 'prv_1', userId: 'prov_1', categoryId: 'srv_plumber', phone: '9988776655' }]
      : []
  ),
}));

beforeEach(() => {
  localStorage.clear();
  useAppStore.setState({
    lang: 'en',
    selectedCity: 'All Cities',
    services: [{ id: 'srv_plumber', nameEn: 'Plumber', nameMr: 'प्लंबर', nameHi: 'प्लंबर' }],
    locations: [
      { id: 'loc_sangli', name: 'Sangli', nameEn: 'Sangli', nameMr: 'सांगली', nameHi: 'सांगली' },
      { id: 'loc_miraj', name: 'Miraj', nameEn: 'Miraj', nameMr: 'मिरज', nameHi: 'मिरज' },
    ],
  });
});

afterEach(cleanup);

describe('CallsPage (outgoing & incoming call logs)', () => {
  it('shows outgoing calls to customers without an incoming tab', async () => {
    useAppStore.setState({
      authUser: { uid: 'cust_1', email: 'rohan@test.com' } as never,
      userProfile: {
        uid: 'cust_1',
        name: 'Rohan',
        email: 'rohan@test.com',
        role: 'customer',
        city: 'Sangli',
        phone: '9876543210',
        address: '',
        favoriteProviders: [],
        favoriteAds: [],
      },
    });
    render(
      <MemoryRouter>
        <CallsPage />
      </MemoryRouter>
    );
    expect(await screen.findByText('Ramesh Plumber')).toBeTruthy();
    expect(screen.getByText('9988776655')).toBeTruthy();
    expect(screen.getByRole('button', { name: /call again/i })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /incoming calls/i })).toBeNull();
  });

  it('shows both My Calls and Incoming Calls tabs for providers', async () => {
    useAppStore.setState({
      authUser: { uid: 'prov_1', email: 'ramesh@test.com' } as never,
      userProfile: {
        uid: 'prov_1',
        name: 'Ramesh Plumber',
        email: 'ramesh@test.com',
        role: 'service',
        city: 'Sangli',
        phone: '9988776655',
        address: '',
        favoriteProviders: [],
        favoriteAds: [],
      },
    });
    render(
      <MemoryRouter>
        <CallsPage />
      </MemoryRouter>
    );
    expect(await screen.findByText('Ramesh Plumber')).toBeTruthy();
    await userEvent.setup().click(screen.getByRole('button', { name: /incoming calls/i }));
    expect(await screen.findByText('Sneha Patil')).toBeTruthy();
    expect(screen.getByText('9123456789')).toBeTruthy();
    expect(screen.getByRole('button', { name: /call back/i })).toBeTruthy();
  });

  it('localizes CallsPage cleanly in Marathi and Hindi', async () => {
    useAppStore.setState({
      lang: 'mr',
      authUser: { uid: 'prov_1', email: 'ramesh@test.com' } as never,
      userProfile: {
        uid: 'prov_1',
        name: 'Ramesh',
        email: 'ramesh@test.com',
        role: 'service',
        city: 'Sangli',
        phone: '9988776655',
        address: '',
        favoriteProviders: [],
        favoriteAds: [],
      },
    });
    const mrView = render(
      <MemoryRouter>
        <CallsPage />
      </MemoryRouter>
    );
    expect(await screen.findByText('कॉल इतिहास')).toBeTruthy();
    expect(screen.getByRole('button', { name: /माझे कॉल/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /आलेले कॉल/i })).toBeTruthy();
    mrView.unmount();

    useAppStore.setState({ lang: 'hi' });
    render(
      <MemoryRouter>
        <CallsPage />
      </MemoryRouter>
    );
    expect(await screen.findByText('कॉल इतिहास')).toBeTruthy();
    expect(screen.getByRole('button', { name: /मेरी कॉल/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /आई हुई कॉल/i })).toBeTruthy();
  });
});
