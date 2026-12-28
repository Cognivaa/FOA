import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import Jobs from './pages/Jobs';
import Quotations from './pages/Quotations';
import Bills from './pages/Bills';
import Payments from './pages/Payments';
import Tasks from './pages/Tasks';
import Employees from './pages/Employees';
import HrLetters from './pages/HrLetters';
import OfferAcceptance from './pages/OfferAcceptance';
import Clients from './pages/Clients';
import Tenders from './pages/Tenders';
import Approvals from './pages/Approvals';
import Settings from './pages/Settings';
import Companies from './pages/Companies';
import Roles from './pages/Roles';
import Departments from './pages/Departments';
import Reports from './pages/Reports';
import SuperAdmin from './pages/SuperAdmin';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/offer-acceptance/:token" element={<OfferAcceptance />} />

          {/* Protected SaaS App Routes */}
          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/jobs" element={<Jobs />} />
            <Route path="/tasks" element={<Tasks defaultWorkType="PROJECT" />} />
            <Route path="/internal-tasks" element={<Tasks defaultWorkType="INTERNAL" />} />
            <Route path="/quotations" element={<Quotations />} />
            <Route path="/tenders" element={<Tenders />} />
            <Route path="/clients" element={<Clients />} />
            <Route path="/bills" element={<Bills />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/approvals" element={<Approvals />} />
            <Route path="/employees" element={<Employees />} />
            <Route path="/hr-letters" element={<HrLetters />} />
            <Route path="/companies" element={<Companies />} />
            <Route path="/departments" element={<Departments />} />
            <Route path="/roles" element={<Roles />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/superadmin" element={<SuperAdmin />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
