import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/AppLayout'
import { RequireAuth } from './components/RequireAuth'
import { DashboardPage } from './pages/DashboardPage.tsx'
import { LoginPage } from './pages/LoginPage.tsx'
import { DepartmentsPage } from './pages/DepartmentsPage.tsx'
import { EmployeesPage } from './pages/EmployeesPage.tsx'
import { PositionsPage } from './pages/PositionsPage.tsx'
import { ContractsPage } from './pages/ContractsPage.tsx'
import { PayrollPage } from './pages/PayrollPage.tsx'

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
        <Route path="hrm/employees" element={<EmployeesPage />} />
        <Route path="hrm/departments" element={<DepartmentsPage />} />
        <Route path="hrm/positions" element={<PositionsPage />} />
        <Route path="hrm/contracts" element={<ContractsPage />} />
        <Route path="hrm/payroll" element={<PayrollPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
