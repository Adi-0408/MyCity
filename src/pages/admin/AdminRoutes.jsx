import { Routes, Route, Navigate } from 'react-router-dom';
import { StoreProvider } from '../../data/store';
import { AdminLoginPage } from './AdminLoginPage';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { DashboardModule } from './DashboardModule';
import { ApprovalsModule } from './ApprovalsModule';
import { ProvidersModule } from './ProvidersModule';
import { CategoriesModule } from './CategoriesModule';
import { CardOrderModule } from './CardOrderModule';
import { LocationsModule } from './LocationsModule';
import { JobAdsModule } from './JobAdsModule';
import { CustomersModule } from './CustomersModule';
import { PaymentsModule } from './PaymentsModule';
import { ReportsModule } from './ReportsModule';

export default function AdminRoutes() {
  return (
    <StoreProvider>
      <Routes>
        <Route path="login" element={<AdminLoginPage />} />
        <Route element={<AdminLayout />}>
          <Route index element={<DashboardModule />} />
          <Route path="approvals" element={<ApprovalsModule />} />
          <Route path="providers" element={<ProvidersModule />} />
          <Route path="categories" element={<CategoriesModule />} />
          <Route path="card-order" element={<CardOrderModule />} />
          <Route path="locations" element={<LocationsModule />} />
          <Route path="ads" element={<JobAdsModule />} />
          <Route path="customers" element={<CustomersModule />} />
          <Route path="payments" element={<PaymentsModule />} />
          <Route path="reports" element={<ReportsModule />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </StoreProvider>
  );
}
