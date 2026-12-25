import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { useAppStore } from '../src/store/useAppStore';
import { PhoneInput } from '../src/components/app/PhoneInput';
import { EmergencyPage } from '../src/pages/app/EmergencyPage';
import { ProfilePage } from '../src/pages/app/ProfilePage';
import { RegisterServicePage } from '../src/pages/app/RegisterServicePage';
import { RequireAuth } from '../src/components/app/RequireAuth';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

vi.mock('../src/data/repositories/catalogRepo', () => ({
  fetchEmergencyHelplines: vi.fn(async () => {
    const { FALLBACK_EMERGENCY_HELPLINES } = await import('../src/data/defaults');
    return { items: FALLBACK_EMERGENCY_HELPLINES, isFallback: true };
  }),
  fetchCategoryFields: vi.fn(async () => []),
  fetchServiceById: vi.fn(async () => null),
  fetchServices: vi.fn(async () => []),
  fetchLocations: vi.fn(async () => []),
  fetchPlatformSettings: vi.fn(async () => ({
    adDailyRate: 100,
    adDurationDays: 1,
    gstRate: 14,
    supportHours: '9-8',
    supportWhatsapp: '919800012345',
    supportPhone: '919800012345',
  })),
}));

beforeEach(() => {
  localStorage.clear();
  useAppStore.setState({
    selectedCity: 'All Cities',
    lang: 'en',
    themeMode: 'light',
    authUser: null,
    userProfile: null,
    services: [
      { id: 'srv_free', nameEn: 'Free Plumber', subscriptionPrice: 0 },
      { id: 'srv_paid', nameEn: 'Paid Electrician', subscriptionPrice: 249 },
    ],
  });
});

afterEach(cleanup);

describe('ApnoCity App critical rules', () => {
  it('PhoneInput strips formatting on paste and caps at 10 digits', async () => {
    function Harness() {
      const [val, setVal] = useState('');
      return <PhoneInput label="Mobile" value={val} onChange={setVal} />;
    }
    render(<Harness />);
    const input = screen.getByLabelText(/mobile/i) as HTMLInputElement;
    await userEvent.setup().click(input);
    await userEvent.setup().paste('+91 98765-43210');
    expect(input.value).toBe('9198765432');
  });

  it('EmergencyPage displays all 8 built-in fallback Indian numbers when offline/empty', async () => {
    render(
      <MemoryRouter>
        <EmergencyPage />
      </MemoryRouter>
    );
    for (const num of ['112', '108', '100', '101', '1091', '1912', '1930', '1098']) {
      expect(await screen.findByText(num)).toBeTruthy();
    }
  });

  it('RegisterServicePage shows Register Free for subscriptionPrice === 0 and Pay for > 0', async () => {
    const view1 = render(
      <MemoryRouter initialEntries={['/register/srv_free']}>
        <Routes>
          <Route path="/register/:serviceId" element={<RegisterServicePage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(await screen.findByRole('button', { name: /register free/i })).toBeTruthy();
    view1.unmount();

    render(
      <MemoryRouter initialEntries={['/register/srv_paid']}>
        <Routes>
          <Route path="/register/:serviceId" element={<RegisterServicePage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(await screen.findByRole('button', { name: /pay & go live.*249/i })).toBeTruthy();
  });

  it('ProfilePage never renders a green SERVICE MAN badge', () => {
    useAppStore.setState({
      authUser: {
        uid: 'u1',
        email: 'partner@test.com',
        displayName: 'Test Partner',
        providerData: [{ providerId: 'password' }],
      } as never,
      userProfile: {
        uid: 'u1',
        name: 'Test Partner',
        email: 'partner@test.com',
        role: 'service',
        city: 'Sangli',
        phone: '9876543210',
        address: 'Vishrambag',
        favoriteProviders: [],
        favoriteAds: [],
      },
    });
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    );
    expect(screen.queryByText(/service man/i)).toBeNull();
  });

  it('RequireAuth redirects unauthenticated users to /login and allows signed-in users through', async () => {
    useAppStore.setState({ authReady: true, authUser: null });
    const view1 = render(
      <MemoryRouter initialEntries={['/app']}>
        <Routes>
          <Route path="/login" element={<div>Login screen reached</div>} />
          <Route path="/app" element={<RequireAuth><div>Protected app</div></RequireAuth>} />
        </Routes>
      </MemoryRouter>
    );
    expect(await screen.findByText('Login screen reached')).toBeTruthy();
    expect(screen.queryByText('Protected app')).toBeNull();
    view1.unmount();

    useAppStore.setState({ authReady: true, authUser: { uid: 'u1', email: 'u@test.com' } as never });
    render(
      <MemoryRouter initialEntries={['/app']}>
        <Routes>
          <Route path="/login" element={<div>Login screen reached</div>} />
          <Route path="/app" element={<RequireAuth><div>Protected app</div></RequireAuth>} />
        </Routes>
      </MemoryRouter>
    );
    expect(await screen.findByText('Protected app')).toBeTruthy();
  });

  it('Switches entire screen text cleanly between Marathi and Hindi with zero English fallbacks', async () => {
    useAppStore.setState({ lang: 'mr' });
    const mrView = render(
      <MemoryRouter>
        <EmergencyPage />
      </MemoryRouter>
    );
    expect(await screen.findByText('आपत्कालीन हेल्पलाइन')).toBeTruthy();
    expect(await screen.findByText('पोलीस नियंत्रण कक्ष')).toBeTruthy();
    expect(screen.queryByText('Emergency Helplines')).toBeNull();
    expect(screen.queryByText('Police Control Room')).toBeNull();
    mrView.unmount();

    useAppStore.setState({ lang: 'hi' });
    render(
      <MemoryRouter>
        <EmergencyPage />
      </MemoryRouter>
    );
    expect(await screen.findByText('आपातकालीन हेल्पलाइन')).toBeTruthy();
    expect(await screen.findByText('पुलिस नियंत्रण कक्ष')).toBeTruthy();
    expect(screen.queryByText('Emergency Helplines')).toBeNull();
    expect(screen.queryByText('Police Control Room')).toBeNull();
  });
});
