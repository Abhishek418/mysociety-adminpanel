import type { ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import LoginScreen from './screens/Login';
import DashboardScreen from './screens/Dashboard';
import MaintenanceScreen from './screens/Maintenance';
import ApprovalsScreen from './screens/Approvals';
import ExpensesScreen from './screens/Expenses';
import ResidentsLedger from './screens/ResidentsLedger';
import SocietyFundLedger from './screens/SocietyFundLedger';
import Settings from './screens/Settings';
import { ThemeProvider } from './contexts/ThemeContext';

// Placeholder empty screens for routing setup
// const DashboardSchema = () => <div className="p-8">Dashboard Home</div>;
// const MaintenanceSchema = () => <div className="p-8">Maintenance Settings</div>; // This dummy schema is no longer needed
// const ApprovalsSchema = () => <div className="p-8">Payment Approvals Queue</div>;
// const ExpensesSchema = () => <div className="p-8">Expense Ledger</div>;

// Protect routes that require login
function ProtectedRoute({ children }: { children: ReactNode }) {
  const token = localStorage.getItem('admin_token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginScreen />} />
          
          {/* Main secured layout */}
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<DashboardScreen />} />
            <Route path="residents" element={<ResidentsLedger />} />
            <Route path="maintenance" element={<MaintenanceScreen />} />
            <Route path="payments" element={<ApprovalsScreen />} />
            <Route path="expenses" element={<ExpensesScreen />} />
            <Route path="fund" element={<SocietyFundLedger />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
