import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';
import AdminLayout from './layouts/AdminLayout';
import CashierLayout from './layouts/CashierLayout';
import LoginPage from './pages/LoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import CashiersPage from './pages/admin/CashiersPage';
import CatalogPage from './pages/admin/CatalogPage';
import OrdersPage from './pages/admin/OrdersPage';
import ReportsPage from './pages/admin/ReportsPage';
import SettingsPage from './pages/admin/SettingsPage';
import POSPage from './pages/cashier/POSPage';
import CashierOrdersPage from './pages/cashier/CashierOrdersPage';
import DailySalesPage from './pages/DailySalesPage';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute role="admin" />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="cashiers" element={<CashiersPage />} />
              <Route path="products" element={<CatalogPage type="products" />} />
              <Route path="categories" element={<CatalogPage type="categories" />} />
              <Route path="orders" element={<OrdersPage mode="admin" />} />
              <Route path="daily-sales" element={<DailySalesPage mode="admin" />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Route>
          <Route element={<ProtectedRoute role="cashier" />}>
            <Route path="/cashier" element={<CashierLayout />}>
              <Route index element={<POSPage />} />
              <Route path="orders" element={<CashierOrdersPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
}

export default App;
