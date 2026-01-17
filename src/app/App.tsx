import { useState } from 'react';
import { Sidebar } from '@/app/components/Sidebar';
import { HomePage } from '@/app/components/HomePage';
import { LoginPage } from '@/app/components/LoginPage';
import { DoctorDashboard } from '@/app/components/DoctorDashboard';
import { NurseDashboard } from '@/app/components/NurseDashboard';
import { ReceptionistDashboard } from '@/app/components/ReceptionistDashboard';
import { PatientsPage } from '@/app/components/PatientsPage';
import { PatientDetailDoctor } from '@/app/components/PatientDetailDoctor';
import { PatientDetailNurse } from '@/app/components/PatientDetailNurse';
import { NotificationsPage } from '@/app/components/NotificationsPage';
import { SettingsPage } from '@/app/components/SettingsPage';
import { ReportsPage } from '@/app/components/ReportsPage';
import { MonitoringPage } from '@/app/components/MonitoringPage';
import { ChatbotButton } from '@/app/components/ChatbotButton';
import { MedicationManagementPage } from '@/app/components/MedicationManagementPage';

type Page = 'overview' | 'patients' | 'reports' | 'monitoring' | 'notifications' | 'settings' | 'patient-detail' | 'medications';

export default function App() {
  const [showHomePage, setShowHomePage] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<'doctor' | 'nurse' | 'receptionist' | null>(null);
  const [selectedRole, setSelectedRole] = useState<'doctor' | 'nurse' | 'receptionist' | null>(null);
  const [currentPage, setCurrentPage] = useState<Page>('overview');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);

  const handleNavigateToLogin = (role?: 'doctor' | 'nurse' | 'receptionist') => {
    setShowHomePage(false);
    if (role) {
      setSelectedRole(role);
    }
  };

  const handleLogin = (role: 'doctor' | 'nurse' | 'receptionist') => {
    setUserRole(role);
    setIsLoggedIn(true);
    setCurrentPage('overview');
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUserRole(null);
    setCurrentPage('overview');
    setSelectedPatientId(null);
    setShowHomePage(true);
  };

  const handleBackToHome = () => {
    setShowHomePage(true);
    setSelectedRole(null);
  };

  const handleNavigate = (page: string) => {
    setCurrentPage(page as Page);
    if (page !== 'patient-detail') {
      setSelectedPatientId(null);
    }
  };

  const handleSelectPatient = (patientId: string) => {
    setSelectedPatientId(patientId);
    setCurrentPage('patient-detail');
  };

  const handleBackFromPatient = () => {
    setSelectedPatientId(null);
    setCurrentPage('patients');
  };

  // Home screen
  if (showHomePage) {
    return <HomePage onNavigateToLogin={handleNavigateToLogin} />;
  }

  // Login screen
  if (!isLoggedIn || !userRole) {
    return <LoginPage onLogin={handleLogin} selectedRole={selectedRole} onBackToHome={handleBackToHome} />;
  }

  // Receptionist Dashboard (no sidebar, standalone page)
  if (userRole === 'receptionist') {
    return <ReceptionistDashboard onLogout={handleLogout} />;
  }

  // Main application
  return (
    <div className={userRole === 'nurse' ? 'min-h-screen bg-gradient-to-br from-purple-50/30 via-[#F9FAFB] to-teal-50/30' : 'min-h-screen bg-[#F9FAFB]'}>
      {/* Sidebar */}
      <Sidebar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        userRole={userRole}
      />

      {/* Main content */}
      <main className="lg:ml-64 min-h-screen transition-all duration-300">
        <div className="p-4 lg:p-8 pt-20 lg:pt-8">
          {/* Overview page */}
          {currentPage === 'overview' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              {userRole === 'doctor' && <DoctorDashboard onNavigate={handleNavigate} />}
              {userRole === 'nurse' && <NurseDashboard />}
            </div>
          )}

          {/* Patients page */}
          {currentPage === 'patients' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <PatientsPage onSelectPatient={handleSelectPatient} />
            </div>
          )}

          {/* Patient detail page */}
          {currentPage === 'patient-detail' && selectedPatientId && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              {userRole === 'doctor' && (
                <PatientDetailDoctor
                  patientId={selectedPatientId}
                  onBack={handleBackFromPatient}
                />
              )}
              {userRole === 'nurse' && (
                <PatientDetailNurse
                  patientId={selectedPatientId}
                  onBack={handleBackFromPatient}
                />
              )}
            </div>
          )}

          {/* Medications page */}
          {currentPage === 'medications' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <MedicationManagementPage userRole={userRole} />
            </div>
          )}

          {/* Reports page */}
          {currentPage === 'reports' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <ReportsPage />
            </div>
          )}

          {/* Monitoring page */}
          {currentPage === 'monitoring' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <MonitoringPage />
            </div>
          )}

          {/* Notifications page */}
          {currentPage === 'notifications' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <NotificationsPage />
            </div>
          )}

          {/* Settings page */}
          {currentPage === 'settings' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <SettingsPage userRole={userRole} onLogout={handleLogout} />
            </div>
          )}
        </div>
      </main>

      {/* Chatbot Button - Available on all pages */}
      <ChatbotButton />
    </div>
  );
}