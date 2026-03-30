import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import CustomerDetail from './pages/CustomerDetail';
import Financial from './pages/Financial';
import Onboarding from './pages/Onboarding';
import Migration from './pages/Migration';
import Alerts from './pages/Alerts';
import Reports from './pages/Reports';
import SalesForm from './pages/SalesForm';
import Users from './pages/Users';
import Vendors from './pages/Vendors';

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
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
          <ProtectedRoute roles={['admin','accounts_staff']}>
            <Financial />
          </ProtectedRoute>
        } />
        <Route path="onboarding" element={
          <ProtectedRoute roles={['admin','support_staff','accounts_staff']}>
            <Onboarding />
          </ProtectedRoute>
        } />
        <Route path="migration" element={
          <ProtectedRoute roles={['admin','support_staff','accounts_staff']}>
            <Migration />
          </ProtectedRoute>
        } />
        <Route path="alerts" element={<Alerts />} />
        <Route path="reports" element={
          <ProtectedRoute roles={['admin']}>
            <Reports />
          </ProtectedRoute>
        } />
        <Route path="new-request" element={
          <ProtectedRoute roles={['sales_rep']}>
            <SalesForm />
          </ProtectedRoute>
        } />
        <Route path="users" element={
          <ProtectedRoute roles={['admin']}>
            <Users />
          </ProtectedRoute>
        } />
        <Route path="vendors" element={
          <ProtectedRoute roles={['admin']}>
            <Vendors />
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
