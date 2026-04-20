import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import Layout from './components/layout/Layout';
import PatientDashboard from './pages/patient/Dashboard';
import DoctorDashboard from './pages/doctor/Dashboard';
import AdminDashboard from './pages/admin/Dashboard';
import UsersAdminPage from './pages/admin/Users';
import AuditAdminPage from './pages/admin/Audit';
import AdminSettingsPage from './pages/admin/Settings';
import SupportAdminPage from './pages/admin/Support';
import DoctorList from './pages/patient/DoctorList';
import AppointmentsManager from './pages/doctor/AppointmentsManager';
import DoctorSettings from './pages/doctor/Settings';
import AboutPage from './pages/shared/About';
import ContactPage from './pages/shared/Contact';
import { api } from './services/api';
import { AppointmentsPage, PatientsPage, SettingsPage, AssistantPage } from './pages/Placeholders';

const getDashboardPath = (role) => {
  if (role === 'admin') return '/admin';
  if (role === 'doctor') return '/doctor';
  return '/patient';
};

const getLoginPath = (role) => {
  if (role === 'admin') return '/login/admin';
  if (role === 'doctor') return '/login/doctor';
  return '/login/patient';
};

const ProtectedRoute = ({ children, allowedRole }) => {
  const user = api.auth.getCurrentUser();
  const allowedRoles = Array.isArray(allowedRole) ? allowedRole : [allowedRole].filter(Boolean);
  
  if (!user) return <Navigate to={getLoginPath(allowedRoles[0])} replace />;
  if (allowedRoles.length && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }
  
  return children;
};

function App() {
  const [isRestoringSession, setIsRestoringSession] = useState(true);

  useEffect(() => {
    api.auth.restoreSession().finally(() => setIsRestoringSession(false));
  }, []);

  useEffect(() => {
    const handlePageShow = (event) => {
      if (event.persisted && !api.auth.getCurrentUser()) {
        window.location.replace('/login/patient');
      }
    };

    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  if (isRestoringSession) {
    return (
      <div className="auth-shell">
        <div className="card" style={{ textAlign: 'center' }}>Loading secure session...</div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/login/patient" replace />} />
      <Route path="/login/patient" element={<Login role="patient" />} />
      <Route path="/login/doctor" element={<Login role="doctor" />} />
      <Route path="/login/admin" element={<Login role="admin" />} />
      <Route path="/signup" element={<Navigate to="/signup/patient" replace />} />
      <Route path="/signup/admin" element={<Signup role="admin" />} />
      <Route path="/signup/patient" element={<Signup role="patient" />} />
      <Route path="/signup/doctor" element={<Signup role="doctor" />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      
      {/* Patient Routes */}
      <Route path="/patient" element={
        <ProtectedRoute allowedRole="patient">
          <Layout>
            <PatientDashboard />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/patient/doctors" element={
        <ProtectedRoute allowedRole="patient">
          <Layout>
            <DoctorList />
          </Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/patient/appointments" element={
        <ProtectedRoute allowedRole="patient">
          <Layout>
            <AppointmentsPage />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/patient/assistant" element={
        <ProtectedRoute allowedRole="patient">
          <Layout>
            <AssistantPage />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/patient/settings" element={
        <ProtectedRoute allowedRole="patient">
          <Layout>
            <SettingsPage />
          </Layout>
        </ProtectedRoute>
      } />
      
      {/* Doctor Routes */}
      <Route path="/doctor" element={
        <ProtectedRoute allowedRole="doctor">
          <Layout>
            <DoctorDashboard />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/doctor/appointments" element={
        <ProtectedRoute allowedRole="doctor">
          <Layout>
            <AppointmentsManager />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/doctor/patients" element={
        <ProtectedRoute allowedRole="doctor">
          <Layout>
            <PatientsPage />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/doctor/settings" element={
        <ProtectedRoute allowedRole="doctor">
          <Layout>
            <DoctorSettings />
          </Layout>
        </ProtectedRoute>
      } />

      {/* Admin Routes */}
      <Route path="/admin" element={
        <ProtectedRoute allowedRole="admin">
          <Layout>
            <AdminDashboard />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/admin/users" element={
        <ProtectedRoute allowedRole="admin">
          <Layout>
            <UsersAdminPage />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/admin/audit" element={
        <ProtectedRoute allowedRole="admin">
          <Layout>
            <AuditAdminPage />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/admin/settings" element={
        <ProtectedRoute allowedRole="admin">
          <Layout>
            <AdminSettingsPage />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/admin/support" element={
        <ProtectedRoute allowedRole="admin">
          <Layout>
            <SupportAdminPage />
          </Layout>
        </ProtectedRoute>
      } />

      <Route path="/about" element={
        <ProtectedRoute allowedRole={['patient', 'doctor', 'admin']}>
          <Layout>
            <AboutPage />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/contact" element={
        <ProtectedRoute allowedRole={['patient', 'doctor', 'admin']}>
          <Layout>
            <ContactPage />
          </Layout>
        </ProtectedRoute>
      } />

      <Route path="/" element={<Navigate to="/login/patient" replace />} />
    </Routes>
  );
}

export default App;
