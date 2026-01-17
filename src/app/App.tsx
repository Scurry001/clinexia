import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { Sidebar } from '../app/components/Sidebar';
import { HomePage } from '../app/components/HomePage';
import { LoginPage } from '../app/components/LoginPage';
import { DoctorDashboard } from '../app/components/DoctorDashboard';
import { NurseDashboard } from '../app/components/NurseDashboard';
import { ReceptionistDashboard } from '../app/components/ReceptionistDashboard';
import { PatientsPage } from '../app/components/PatientsPage';
import { PatientDetailDoctor } from '../app/components/PatientDetailDoctor';
import { PatientDetailNurse } from '../app/components/PatientDetailNurse';
import { NotificationsPage } from '../app/components/NotificationsPage';
import { SettingsPage } from '../app/components/SettingsPage';
import { ReportsPage } from '../app/components/ReportsPage';
import { MonitoringPage } from '../app/components/MonitoringPage';
import { ChatbotButton } from '../app/components/ChatbotButton';
import { MedicationManagementPage } from '../app/components/MedicationManagementPage';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<'doctor' | 'nurse' | 'receptionist' | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const timer = setTimeout(() => {
      fetch('/api/simulate_welcome_alert', { method: 'POST' })
        .catch(err => console.error("Failed to trigger welcome alert:", err));
    }, 30000);
    return () => clearTimeout(timer);
  }, []);

  const handleNavigateToLogin = (role?: 'doctor' | 'nurse' | 'receptionist') => {
    navigate(role ? `/login?role=${role}` : '/login');
  };

  const handleLogin = (role: 'doctor' | 'nurse' | 'receptionist') => {
    setUserRole(role);
    setIsLoggedIn(true);
    if (role === 'receptionist') {
      navigate('/receptionist');
    } else {
      navigate('/overview');
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUserRole(null);
    navigate('/');
  };

  const handleBackToHome = () => {
    navigate('/');
  };

  const handleNavigate = (page: string) => {
    navigate(`/${page}`);
  };

  const handleSelectPatient = (patientId: string) => {
    navigate(`/patients/${patientId}`);
  };

  const handleBackFromPatient = () => {
    navigate('/patients');
  };

  // Determine if sidebar should be shown
  const isAuthRoute = location.pathname === '/' || location.pathname === '/login' || location.pathname === '/receptionist';
  const showSidebar = isLoggedIn && !isAuthRoute;

  // Layout wrapper for authenticated dashboard pages
  const DashboardLayout = ({ children }: { children: React.ReactNode }) => (
    <div className={userRole === 'nurse' ? 'min-h-screen bg-gradient-to-br from-purple-50/30 via-[#F9FAFB] to-teal-50/30' : 'min-h-screen bg-[#F9FAFB]'}>
      <Sidebar
        currentPage={location.pathname.substring(1).split('/')[0] || 'overview'}
        onNavigate={handleNavigate}
        userRole={userRole as 'doctor' | 'nurse'}
      />
      <main className="lg:ml-64 min-h-screen transition-all duration-300">
        <div className="p-4 lg:p-8 pt-20 lg:pt-8">
          {children}
        </div>
      </main>
      <ChatbotButton />
    </div>
  );

  return (
    <Routes>
      <Route path="/" element={<HomePage onNavigateToLogin={handleNavigateToLogin} />} />

      <Route path="/login" element={
        <LoginPage
          onLogin={handleLogin}
          selectedRole={new URLSearchParams(location.search).get('role') as any}
          onBackToHome={handleBackToHome}
        />
      } />

      {/* Receptionist Route - Standalone */}
      <Route path="/receptionist" element={
        isLoggedIn && userRole === 'receptionist' ? (
          <ReceptionistDashboard onLogout={handleLogout} />
        ) : (
          <Navigate to="/login?role=receptionist" />
        )
      } />

      {/* Dashboard Routes */}
      <Route path="/overview" element={
        isLoggedIn ? (
          <DashboardLayout>
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              {userRole === 'doctor' && <DoctorDashboard onNavigate={handleNavigate} />}
              {userRole === 'nurse' && <NurseDashboard />}
            </div>
          </DashboardLayout>
        ) : <Navigate to="/" />
      } />

      <Route path="/patients" element={
        isLoggedIn ? (
          <DashboardLayout>
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <PatientsPage onSelectPatient={handleSelectPatient} />
            </div>
          </DashboardLayout>
        ) : <Navigate to="/" />
      } />

      <Route path="/patients/:id" element={
        isLoggedIn ? (
          <DashboardLayout>
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              {/* Wrapper to extract ID from URL param if needed, or pass selectedPatientId state if persisting */}
              {/* Using a wrapper component to extract params would be cleaner, but simple inline here */}
              <PatientDetailWrapper
                userRole={userRole}
                onBack={handleBackFromPatient}
              />
            </div>
          </DashboardLayout>
        ) : <Navigate to="/" />
      } />

      <Route path="/medications" element={
        isLoggedIn ? (
          <DashboardLayout>
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <MedicationManagementPage userRole={userRole} />
            </div>
          </DashboardLayout>
        ) : <Navigate to="/" />
      } />

      <Route path="/reports" element={
        isLoggedIn ? (
          <DashboardLayout>
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <ReportsPage />
            </div>
          </DashboardLayout>
        ) : <Navigate to="/" />
      } />

      <Route path="/monitoring" element={
        isLoggedIn ? (
          <DashboardLayout>
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <MonitoringPage />
            </div>
          </DashboardLayout>
        ) : <Navigate to="/" />
      } />

      <Route path="/notifications" element={
        isLoggedIn ? (
          <DashboardLayout>
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <NotificationsPage />
            </div>
          </DashboardLayout>
        ) : <Navigate to="/" />
      } />

      <Route path="/settings" element={
        isLoggedIn ? (
          <DashboardLayout>
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <SettingsPage userRole={userRole} onLogout={handleLogout} />
            </div>
          </DashboardLayout>
        ) : <Navigate to="/" />
      } />

      {/* Catch all redirect */}
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

// Helper to extract params
import { useParams } from 'react-router-dom';
function PatientDetailWrapper({ userRole, onBack }: { userRole: any, onBack: () => void }) {
  const { id } = useParams();
  if (!id) return null;

  if (userRole === 'doctor') {
    return <PatientDetailDoctor patientId={id} onBack={onBack} />;
  }
  if (userRole === 'nurse') {
    return <PatientDetailNurse patientId={id} onBack={onBack} />;
  }
  return null;
}