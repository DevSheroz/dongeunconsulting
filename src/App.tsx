import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { CentralDataProvider } from './contexts/CentralDataContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './components/layout/MainLayout';
import { LoginPage } from './pages/auth/LoginPage';
import { SetupTwoFactorPage } from './pages/auth/SetupTwoFactorPage';
import { StudentOnboardingPage } from './pages/auth/StudentOnboardingPage';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { ConsultantDashboard } from './pages/consultant/ConsultantDashboard';
import { CallCenterDashboard } from './pages/callcenter/CallCenterDashboard';
import { DirectorDashboard } from './pages/director/DirectorDashboard';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { UniversitiesPage } from './pages/admin/UniversitiesPage';
import { EmployeesPage } from './pages/admin/EmployeesPage';
import { AdminTariffsPage } from './pages/admin/AdminTariffsPage';
import { AdminActivityPage } from './pages/admin/AdminActivityPage';
import { AdminRequestsPage } from './pages/admin/AdminRequestsPage';
import { AdminSecurityPage } from './pages/admin/AdminSecurityPage';
import { TariffMatrix } from './components/finance/TariffMatrix';
import { KdbBankInfoPage } from './pages/kdb/KdbBankInfoPage';
import { GroupsPage } from './pages/groups/GroupsPage';
import { UserProfilePage } from './pages/profile/UserProfilePage';
import { RemindersPage } from './pages/crm/RemindersPage';
import { SalesScriptsAndQuizWidget } from './components/crm/SalesScriptsAndQuizWidget';
import { ApplyPage, isApplyHost } from './pages/public/ApplyPage';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <NotificationProvider>
        <CentralDataProvider>
          <BrowserRouter>
            {isApplyHost() ? (
              // apply.dongeunconsulting.com: the consultation page at every path.
              <Routes>
                <Route path="*" element={<ApplyPage />} />
              </Routes>
            ) : (
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/apply" element={<ApplyPage />} />
              <Route path="/setup-2fa" element={<SetupTwoFactorPage />} />
              <Route path="/welcome" element={<StudentOnboardingPage />} />

              {/* Protected Routes wrapped inside MainLayout */}
              <Route
                element={
                  <ProtectedRoute>
                    <MainLayout />
                  </ProtectedRoute>
                }
              >
                {/* Shared User Profile Page across all roles */}
                <Route path="/profile" element={<UserProfilePage />} />

                {/* Sales Scripts, University Knowledge Base & Assessment Quiz */}
                <Route
                  path="/sales-scripts"
                  element={
                    <ProtectedRoute allowedRoles={['CONSULTANT', 'CALL_CENTER', 'DIRECTOR', 'BOSH_RAHBAR', 'RAHBAR', 'ADMIN', 'ACCOUNTANT']}>
                      <SalesScriptsAndQuizWidget />
                    </ProtectedRoute>
                  }
                />

                {/* Top-Level Convenience Alias Routes */}
                <Route path="/dashboard" element={<Navigate to="/call-center" replace />} />
                <Route path="/leads" element={<ProtectedRoute allowedRoles={['CONSULTANT', 'CALL_CENTER', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><CallCenterDashboard /></ProtectedRoute>} />
                <Route path="/students" element={<ProtectedRoute allowedRoles={['CONSULTANT', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><ConsultantDashboard /></ProtectedRoute>} />
                <Route path="/contracts" element={<ProtectedRoute allowedRoles={['CONSULTANT', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><ConsultantDashboard /></ProtectedRoute>} />
                <Route path="/tariffs" element={<ProtectedRoute allowedRoles={['CONSULTANT', 'CALL_CENTER', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><TariffMatrix /></ProtectedRoute>} />
                <Route path="/reminders" element={<ProtectedRoute allowedRoles={['CONSULTANT', 'CALL_CENTER', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><RemindersPage /></ProtectedRoute>} />

                {/* Shared KDB Bank Sho't Ma'lumotlari Page across all modules */}
                <Route path="/kdb-bank" element={<KdbBankInfoPage />} />

                {/* Employee Groups Management Page */}
                <Route path="/groups" element={<ProtectedRoute allowedRoles={['CONSULTANT', 'CALL_CENTER', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><GroupsPage /></ProtectedRoute>} />

                {/* Student Portal Sub-Routes */}
                <Route path="/student" element={<ProtectedRoute allowedRoles={['STUDENT']}><StudentDashboard /></ProtectedRoute>} />
                <Route path="/student/profile" element={<Navigate to="/profile" replace />} />
                <Route path="/student/progress" element={<ProtectedRoute allowedRoles={['STUDENT']}><StudentDashboard /></ProtectedRoute>} />
                <Route path="/student/documents" element={<ProtectedRoute allowedRoles={['STUDENT']}><StudentDashboard /></ProtectedRoute>} />
                <Route path="/student/payments" element={<ProtectedRoute allowedRoles={['STUDENT']}><StudentDashboard /></ProtectedRoute>} />
                <Route path="/student/kdb-bank" element={<ProtectedRoute allowedRoles={['STUDENT']}><StudentDashboard /></ProtectedRoute>} />
                <Route path="/student/universities" element={<ProtectedRoute allowedRoles={['STUDENT']}><UniversitiesPage /></ProtectedRoute>} />

                {/* Consultant Portal Sub-Routes */}
                <Route path="/consultant" element={<ProtectedRoute allowedRoles={['CONSULTANT', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><ConsultantDashboard /></ProtectedRoute>} />
                <Route path="/consultant/students" element={<ProtectedRoute allowedRoles={['CONSULTANT', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><ConsultantDashboard /></ProtectedRoute>} />
                <Route path="/consultant/leads" element={<ProtectedRoute allowedRoles={['CONSULTANT', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><CallCenterDashboard /></ProtectedRoute>} />
                <Route path="/consultant/reminders" element={<ProtectedRoute allowedRoles={['CONSULTANT', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><RemindersPage /></ProtectedRoute>} />
                <Route path="/consultant/progress" element={<ProtectedRoute allowedRoles={['CONSULTANT', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><ConsultantDashboard /></ProtectedRoute>} />
                <Route path="/consultant/tariffs" element={<ProtectedRoute allowedRoles={['CONSULTANT', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><TariffMatrix /></ProtectedRoute>} />
                <Route path="/consultant/universities" element={<ProtectedRoute allowedRoles={['CONSULTANT', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><UniversitiesPage /></ProtectedRoute>} />

                {/* Call Center Portal Sub-Routes */}
                <Route path="/call-center" element={<ProtectedRoute allowedRoles={['CALL_CENTER', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><CallCenterDashboard /></ProtectedRoute>} />
                <Route path="/call-center/crm" element={<ProtectedRoute allowedRoles={['CALL_CENTER', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><CallCenterDashboard /></ProtectedRoute>} />
                {/* The call centre converts leads into students, so it manages them
                    too. Account actions are limited to STUDENT targets by the
                    Edge Functions, not by this route. */}
                <Route path="/call-center/students" element={<ProtectedRoute allowedRoles={['CALL_CENTER', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><ConsultantDashboard /></ProtectedRoute>} />
                <Route path="/call-center/followups" element={<ProtectedRoute allowedRoles={['CALL_CENTER', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><RemindersPage /></ProtectedRoute>} />
                <Route path="/call-center/tariffs" element={<ProtectedRoute allowedRoles={['CALL_CENTER', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><TariffMatrix /></ProtectedRoute>} />
                <Route path="/call-center/universities" element={<ProtectedRoute allowedRoles={['CALL_CENTER', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><UniversitiesPage /></ProtectedRoute>} />

                {/* Director Executive Portal Sub-Routes */}
                <Route path="/director" element={<ProtectedRoute allowedRoles={['DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><DirectorDashboard /></ProtectedRoute>} />
                <Route path="/director/employees" element={<ProtectedRoute allowedRoles={['DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><EmployeesPage /></ProtectedRoute>} />
                <Route path="/director/reminders" element={<ProtectedRoute allowedRoles={['DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><RemindersPage /></ProtectedRoute>} />
                <Route path="/director/reports" element={<ProtectedRoute allowedRoles={['DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><DirectorDashboard /></ProtectedRoute>} />
                <Route path="/director/revenue" element={<ProtectedRoute allowedRoles={['DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><DirectorDashboard /></ProtectedRoute>} />
                <Route path="/director/tariffs" element={<ProtectedRoute allowedRoles={['DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><TariffMatrix /></ProtectedRoute>} />
                <Route path="/director/universities" element={<ProtectedRoute allowedRoles={['DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><UniversitiesPage /></ProtectedRoute>} />

                {/* Admin Portal Sub-Routes */}
                <Route path="/admin" element={<ProtectedRoute allowedRoles={['ADMIN', 'ACCOUNTANT']}><AdminDashboard /></ProtectedRoute>} />
                <Route path="/admin/employees" element={<ProtectedRoute allowedRoles={['ADMIN', 'ACCOUNTANT']}><EmployeesPage /></ProtectedRoute>} />
                <Route path="/admin/reminders" element={<ProtectedRoute allowedRoles={['ADMIN', 'ACCOUNTANT']}><RemindersPage /></ProtectedRoute>} />
                {/* The old "Foydalanuvchilar & Rollar" tab duplicated Xodimlar; keep its bookmarks working */}
                <Route path="/admin/users" element={<Navigate to="/admin/employees" replace />} />
                <Route path="/admin/tariffs" element={<ProtectedRoute allowedRoles={['ADMIN', 'ACCOUNTANT']}><AdminTariffsPage /></ProtectedRoute>} />
                <Route path="/admin/activity" element={<ProtectedRoute allowedRoles={['DIRECTOR', 'ADMIN', 'ACCOUNTANT']}><AdminActivityPage /></ProtectedRoute>} />
                <Route path="/admin/requests" element={<ProtectedRoute allowedRoles={['ADMIN', 'ACCOUNTANT']}><AdminRequestsPage /></ProtectedRoute>} />
                <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminSecurityPage /></ProtectedRoute>} />
                <Route path="/admin/universities" element={<ProtectedRoute allowedRoles={['ADMIN', 'ACCOUNTANT']}><UniversitiesPage /></ProtectedRoute>} />
              </Route>

              {/* Default Catch-All Redirection */}
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
            )}
          </BrowserRouter>
        </CentralDataProvider>
      </NotificationProvider>
    </AuthProvider>
  );
};

export default App;
