import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Spin } from 'antd';
import { AuthProvider, useAuth } from './contexts/AuthContext';

/* ── Layout ── */
import { Layout } from './components/layout';

/* ── Pages ── */
import Login          from './pages/Login';
import Dashboard      from './pages/Dashboard';
import Customers      from './pages/Customers';
import CustomerDetail from './pages/CustomerDetail';
import Financial      from './pages/Financial';
import Onboarding     from './pages/Onboarding';
import Migration      from './pages/Migration';
import Accounting     from './pages/Accounting';
import Alerts         from './pages/Alerts';
import Reports        from './pages/Reports';
import SalesForm      from './pages/SalesForm';
import Users          from './pages/Users';
import Vendors        from './pages/Vendors';

/**
 * ProtectedRoute — guards by auth and optional module access.
 * @param {string} module   - module key to check (optional)
 * @param {string} minLevel - 'view' | 'edit' | 'manage' (default: 'view')
 */
function ProtectedRoute({ children, module, minLevel = 'view' }) {
  const { user, loading, canModule } = useAuth();
  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
      <Spin size="large" />
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (module && !canModule(module, minLevel)) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="customers" element={<Customers />} />
        <Route path="customers/:id" element={<CustomerDetail />} />
        <Route path="financial" element={
          <ProtectedRoute module="financial">
            <Financial />
          </ProtectedRoute>
        } />
        <Route path="onboarding" element={
          <ProtectedRoute module="onboarding">
            <Onboarding />
          </ProtectedRoute>
        } />
        <Route path="migration" element={
          <ProtectedRoute module="migration">
            <Migration />
          </ProtectedRoute>
        } />
        <Route path="accounting" element={
          <ProtectedRoute module="accounting">
            <Accounting />
          </ProtectedRoute>
        } />
        <Route path="alerts" element={
          <ProtectedRoute module="alerts">
            <Alerts />
          </ProtectedRoute>
        } />
        <Route path="reports" element={
          <ProtectedRoute module="reports">
            <Reports />
          </ProtectedRoute>
        } />
        <Route path="users" element={
          <ProtectedRoute module="users">
            <Users />
          </ProtectedRoute>
        } />
        <Route path="vendors" element={
          <ProtectedRoute module="vendors">
            <Vendors />
          </ProtectedRoute>
        } />
        <Route path="new-request" element={
          <ProtectedRoute roles={['sales_rep']}>
            <SalesForm />
          </ProtectedRoute>
        } />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
