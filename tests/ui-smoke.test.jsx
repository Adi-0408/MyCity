import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach } from 'vitest';
import { LanguageProvider } from '../src/hooks/useLanguage';
import { Navbar } from '../src/components/landing/Navbar';
import { ProvidersSection } from '../src/components/landing/ProvidersSection';
import { AdminLayout } from '../src/components/admin/AdminLayout';
import { AdminLoginPage } from '../src/pages/admin/AdminLoginPage';
import { ProvidersModule } from '../src/pages/admin/ProvidersModule';
import { ApprovalsModule } from '../src/pages/admin/ApprovalsModule';
import { PaymentsModule } from '../src/pages/admin/PaymentsModule';
import { ReportsModule } from '../src/pages/admin/ReportsModule';
import { AdminUsersModule } from '../src/pages/admin/AdminUsersModule';
import { useDialogFocus } from '../src/components/admin/useDialogFocus';

const mockStore = vi.hoisted(() => ({ current: null }));
vi.mock('../src/data/store', () => ({ useMyCityStore: () => mockStore.current }));
vi.mock('../src/hooks/usePrefersReducedMotion', () => ({ usePrefersReducedMotion: () => true }));

const baseDb = () => ({
  providers: [], jobAds: [], categories: [], locations: [], admins: [],
  payments: [], callLogs: [], auditLogs: [], settings: { gstRate: 14, adDailyRate: 100, adModerationRequired: false, callingMode: 'direct' }, categoryFields: [],
});

beforeEach(() => {
  localStorage.clear();
  mockStore.current = {
    db: baseDb(),
    dbStatus: 'connected',
    dbError: null,
    writeError: null,
    clearWriteError: vi.fn(),
    adminUser: { name: 'Admin', email: 'admin@gmail.com', role: 'super_admin' },
    authReady: true,
    logoutAdmin: vi.fn(),
    loginAdmin: vi.fn(async () => ({ ok: true })),
    toggleProviderStatus: vi.fn(),
    toggleProviderFeatured: vi.fn(),
    markProviderReviewed: vi.fn(),
    requestProviderChanges: vi.fn(),
    logAadhaarView: vi.fn(),
    issueRefund: vi.fn(),
    updateSettings: vi.fn(),
    saveSubscriptionPlan: vi.fn(),
    deleteSubscriptionPlan: vi.fn(),
  };
  window.matchMedia = vi.fn().mockImplementation(() => ({
    matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    addListener: vi.fn(), removeListener: vi.fn(),
  }));
  window.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(cleanup);

describe('UI workflow smoke checks with isolated store data', () => {
  it('keeps landing navigation and language switching available', async () => {
    const onScrollTo = vi.fn();
    render(<LanguageProvider><Navbar onScrollTo={onScrollTo} activeSectionId="hero" /></LanguageProvider>);
    const user = userEvent.setup();
    await user.click(screen.getAllByRole('button', { name: /providers/i })[0]);
    expect(onScrollTo).toHaveBeenCalledWith('providers');
    await user.click(screen.getByRole('button', { name: /switch language/i }));
    await waitFor(() => expect(document.documentElement.lang).toBe('mr'));
  });

  it('shows each profession once in a centered, pausable panel', async () => {
    render(<LanguageProvider><ProvidersSection onScrollTo={vi.fn()} /></LanguageProvider>);
    const panel = screen.getByTestId('profession-showcase');
    expect(panel.querySelectorAll('.profession-chip')).toHaveLength(10);
    expect(panel.getAttribute('data-paused')).toBe('false');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Pause category motion' }));
    expect(panel.getAttribute('data-paused')).toBe('true');
    expect(screen.getByRole('button', { name: 'Play category motion' })).toBeTruthy();
  });

  it('uses the single admin sign in and routes to the admin page', async () => {
    mockStore.current.db.admins = [];
    render(
      <MemoryRouter initialEntries={['/admin/login']}>
        <Routes>
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<div>Admin reached</div>} />
        </Routes>
      </MemoryRouter>
    );
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Password'), 'longer-password');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(mockStore.current.loginAdmin).toHaveBeenCalledWith('admin@gmail.com', 'longer-password');
    expect(screen.queryByText(/one-click role demo access/i)).toBeNull();
    expect(await screen.findByText('Admin reached')).toBeTruthy();
  });

  it('rejects old staff roles from admin modules', () => {
    mockStore.current.adminUser = { name: 'Test Moderator', role: 'moderator' };
    render(
      <MemoryRouter initialEntries={['/admin/payments']}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="payments" element={<div>Payment controls</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Access Restricted')).toBeTruthy();
    expect(screen.queryByText('Payment controls')).toBeNull();
  });

  it('keeps provider status actions connected to the existing store action', async () => {
    mockStore.current.db.providers = [{
      id: 'provider-1', name: 'Test Provider', phone: '9999999999',
      address: 'Sangli', status: 'active', categoryId: 'cat-1',
      townId: 'town-1', aadhaarMasked: 'XXXX', adminReviewed: false,
    }];
    render(<ProvidersModule />);
    await userEvent.setup().click(screen.getByRole('button', { name: /suspend/i }));
    expect(mockStore.current.toggleProviderStatus).toHaveBeenCalledWith('provider-1', 'suspended');
  });

  it('keeps paid submission review connected to the existing store action', async () => {
    mockStore.current.db.providers = [{
      id: 'provider-2', name: 'Review Provider', phone: '9888888888',
      address: 'Sangli', status: 'active', categoryId: 'cat-1',
      townId: 'town-1', aadhaarMasked: 'XXXX', adminReviewed: false,
      answers: {},
    }];
    render(<ApprovalsModule />);
    await userEvent.setup().click(screen.getByRole('button', { name: /verify & keep live/i }));
    expect(mockStore.current.markProviderReviewed).toHaveBeenCalledWith('provider-2');
  });

  it('keeps refund requests connected to the existing store action', async () => {
    mockStore.current.adminUser = { name: 'Admin', role: 'super_admin' };
    mockStore.current.db.payments = [{
      id: 'payment-1', userName: 'Test Customer', categoryOrAd: 'Plan',
      gatewayId: 'gateway-test', amount: 100, gst: 14, total: 114, status: 'paid',
    }];
    render(<PaymentsModule />);
    await userEvent.setup().click(screen.getByRole('button', { name: /refund/i }));
    expect(mockStore.current.issueRefund).toHaveBeenCalledWith('payment-1', 'Admin initiated refund');
  });

  it('keeps CSV export local and available', async () => {
    const createObjectURL = vi.fn(() => 'blob:test');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(<ReportsModule />);
    await userEvent.setup().click(screen.getByRole('button', { name: /export csv/i }));
    expect(createObjectURL).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test');
    click.mockRestore();
  });

  it('shows audit activity without staff account controls', () => {
    mockStore.current.db.auditLogs = [{ id: 'audit-1', action: 'Reviewed provider', actorEmail: 'admin@gmail.com', timestamp: '2026-12-19T10:00:00Z' }];
    render(<AdminUsersModule />);
    expect(screen.getByText('Reviewed provider')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /add staff user/i })).toBeNull();
  });

  it('keeps confirmation focus inside the dialog and restores it on Escape', async () => {
    function ConfirmationHarness() {
      const [open, setOpen] = useState(false);
      const dialogRef = useDialogFocus(open, () => setOpen(false));
      return <>
        <button onClick={() => setOpen(true)}>Open confirmation</button>
        {open && <div ref={dialogRef} role="dialog" aria-label="Confirmation">
          <button onClick={() => setOpen(false)}>Cancel</button>
          <button>Confirm</button>
        </div>}
      </>;
    }
    const user = userEvent.setup();
    render(<ConfirmationHarness />);
    const opener = screen.getByRole('button', { name: 'Open confirmation' });
    await user.click(opener);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Confirm' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});
