import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/AppLayout'
import { RequireAuth } from './components/RequireAuth'
import { RequireRole } from './components/RequireRole.tsx'
import { DashboardPage } from './pages/DashboardPage.tsx'
import { LoginPage } from './pages/LoginPage.tsx'
import { DepartmentsPage } from './pages/DepartmentsPage.tsx'
import { DegreesPage } from './pages/DegreesPage.tsx'
import { EmployeesPage } from './pages/EmployeesPage.tsx'
import { EmployeeDetailPage } from './pages/EmployeeDetailPage.tsx'
import { PositionsPage } from './pages/PositionsPage.tsx'
import { ContractsPage } from './pages/ContractsPage.tsx'
import { PayrollPage } from './pages/PayrollPage.tsx'
import { BusinessTripsPage } from './pages/BusinessTripsPage.tsx'
import { LeaveRequestsPage } from './pages/LeaveRequestsPage.tsx'
import { MeProfilePage } from './pages/MeProfilePage.tsx'
import { MeLeaveRequestsPage } from './pages/MeLeaveRequestsPage.tsx'
import { MePayrollPage } from './pages/MePayrollPage.tsx'
import { MeBusinessTripsPage } from './pages/MeBusinessTripsPage.tsx'
import { MeAccountPage } from './pages/MeAccountPage.tsx'
import { MeContractsPage } from './pages/MeContractsPage.tsx'
import { EthnicitiesPage } from './pages/EthnicitiesPage.tsx'
import { NationalitiesPage } from './pages/NationalitiesPage.tsx'
import { ReligionsPage } from './pages/ReligionsPage.tsx'
import { AllowancesPage } from './pages/AllowancesPage.tsx'
import { DeductionsPage } from './pages/DeductionsPage.tsx'
import { ReportsPage } from './pages/ReportsPage.tsx'
import { SpecializationsPage } from './pages/SpecializationsPage.tsx'
import { EducationLevelsPage } from './pages/EducationLevelsPage.tsx'
import { RewardsPage } from './pages/RewardsPage.tsx'
import { WorkTimePage } from './pages/WorkTimePage.tsx'
import { AdminUsersPage } from './pages/AdminUsersPage.tsx'

import { WorkHistoryPage } from './pages/WorkHistoryPage.tsx'
import { ChatPage } from './pages/ChatPage.tsx'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />

        {/* Admin / Manager */}
        <Route
          path="hrm/employees"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <EmployeesPage />
            </RequireRole>
          }
        />
        <Route
          path="hrm/employees/:id"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <EmployeeDetailPage />
            </RequireRole>
          }
        />
        <Route
          path="hrm/departments"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <DepartmentsPage />
            </RequireRole>
          }
        />
        <Route
          path="hrm/degrees"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <DegreesPage />
            </RequireRole>
          }
        />
        <Route
          path="hrm/positions"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <PositionsPage />
            </RequireRole>
          }
        />
        <Route
          path="hrm/specializations"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <SpecializationsPage />
            </RequireRole>
          }
        />
        <Route
          path="hrm/education-levels"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <EducationLevelsPage />
            </RequireRole>
          }
        />

        <Route
          path="hrm/ethnicities"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <EthnicitiesPage />
            </RequireRole>
          }
        />
        <Route
          path="hrm/nationalities"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <NationalitiesPage />
            </RequireRole>
          }
        />
        <Route
          path="hrm/religions"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <ReligionsPage />
            </RequireRole>
          }
        />

        <Route
          path="hrm/payroll"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <PayrollPage />
            </RequireRole>
          }
        />
        <Route
          path="hrm/allowances"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <AllowancesPage />
            </RequireRole>
          }
        />
        <Route
          path="hrm/deductions"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <DeductionsPage />
            </RequireRole>
          }
        />
        <Route
          path="hrm/rewards"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <RewardsPage />
            </RequireRole>
          }
        />
        <Route
          path="hrm/work-time"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <WorkTimePage />
            </RequireRole>
          }
        />
        <Route
          path="admin/users"
          element={
            <RequireRole allow={['ADMIN']}>
              <AdminUsersPage />
            </RequireRole>
          }
        />
        <Route
          path="hrm/contracts"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <ContractsPage />
            </RequireRole>
          }
        />
        <Route
          path="hrm/business-trips"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <BusinessTripsPage />
            </RequireRole>
          }
        />
        <Route
          path="hrm/leave-requests"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <LeaveRequestsPage />
            </RequireRole>
          }
        />
        <Route
          path="hrm/work-history"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <WorkHistoryPage />
            </RequireRole>
          }
        />
        <Route
          path="reports"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER']}>
              <ReportsPage />
            </RequireRole>
          }
        />

        <Route
          path="chat"
          element={
            <RequireRole allow={['ADMIN', 'MANAGER', 'USER']}>
              <ChatPage />
            </RequireRole>
          }
        />

        {/* User-only */}
        <Route
          path="me/profile"
          element={
            <RequireRole allow={['USER']}>
              <MeProfilePage />
            </RequireRole>
          }
        />
        <Route
          path="me/payroll"
          element={
            <RequireRole allow={['USER']}>
              <MePayrollPage />
            </RequireRole>
          }
        />
        <Route
          path="me/business-trips"
          element={
            <RequireRole allow={['USER']}>
              <MeBusinessTripsPage />
            </RequireRole>
          }
        />
        <Route
          path="me/contracts"
          element={
            <RequireRole allow={['USER']}>
              <MeContractsPage />
            </RequireRole>
          }
        />
        <Route
          path="me/leave-requests"
          element={
            <RequireRole allow={['USER']}>
              <MeLeaveRequestsPage />
            </RequireRole>
          }
        />
        <Route
          path="me/account"
          element={
            <RequireRole allow={['USER']}>
              <MeAccountPage />
            </RequireRole>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
