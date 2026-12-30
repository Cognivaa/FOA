import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const OfferAcceptance = lazy(() => import('./pages/OfferAcceptance'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Projects = lazy(() => import('./pages/Projects'));
const Jobs = lazy(() => import('./pages/Jobs'));
const Quotations = lazy(() => import('./pages/Quotations'));
const Bills = lazy(() => import('./pages/Bills'));
const Payments = lazy(() => import('./pages/Payments'));
const Tasks = lazy(() => import('./pages/Tasks'));
const Employees = lazy(() => import('./pages/Employees'));
const HrLetters = lazy(() => import('./pages/HrLetters'));
const Clients = lazy(() => import('./pages/Clients'));
const Tenders = lazy(() => import('./pages/Tenders'));
const Approvals = lazy(() => import('./pages/Approvals'));
const Settings = lazy(() => import('./pages/Settings'));
const Companies = lazy(() => import('./pages/Companies'));
const Roles = lazy(() => import('./pages/Roles'));
const Departments = lazy(() => import('./pages/Departments'));
const Reports = lazy(() => import('./pages/Reports'));
const SuperAdmin = lazy(() => import('./pages/SuperAdmin'));

const RouteFallback = () => (
  <div className="min-h-[240px] flex items-center justify-center">
    <div className="w-7 h-7 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
  </div>
);

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<RouteFallback />}>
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
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}
