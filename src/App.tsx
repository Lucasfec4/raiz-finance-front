import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './modules/LoginPage';
import { Dashboard } from './pages/dashboard/Dashboard';
import { Receipts } from './pages/receipts/Receipts';
import { Debts } from './pages/debts/Debts';
import { ProtectedRoute } from './routes/ProtectedRoute';
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cadastro" element={<LoginPage />} />
        <Route path="/esqueci-senha" element={<LoginPage />} />
        <Route path="/verificar-codigo" element={<LoginPage />} />
        <Route path="/redefinir-senha" element={<LoginPage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receipts"
          element={
            <ProtectedRoute>
              <Receipts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/debts"
          element={
            <ProtectedRoute>
              <Debts />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
