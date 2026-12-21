import { Routes, Route, Navigate } from 'react-router-dom';
import { AdminLoginPage } from './AdminLoginPage';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { DashboardModule } from './DashboardModule';
import { ApprovalsModule } from './ApprovalsModule';
import { ProvidersModule } from './ProvidersModule';
import { CategoriesModule } from './CategoriesModule';
import { LocationsModule } from './LocationsModule';
import { JobAdsModule } from './JobAdsModule';
import { CustomersModule } from './CustomersModule';
import { PaymentsModule } from './PaymentsModule';
import { ReportsModule } from './ReportsModule';
import { AdminUsersModule } from './AdminUsersModule';

export default function AdminRoutes() {
  return (
    <Routes>
      <Route path="login" element={<AdminLoginPage />} />
      <Route element={<AdminLayout />}>
        <Route index element={<DashboardModule />} />
        <Route path="approvals" element={<ApprovalsModule />} />
        <Route path="providers" element={<ProvidersModule />} />
        <Route path="categories" element={<CategoriesModule />} />
        <Route path="locations" element={<LocationsModule />} />
        <Route path="ads" element={<JobAdsModule />} />
        <Route path="customers" element={<CustomersModule />} />
        <Route path="payments" element={<PaymentsModule />} />
        <Route path="reports" element={<ReportsModule />} />
        <Route path="users" element={<AdminUsersModule />} />
      </Route>
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
