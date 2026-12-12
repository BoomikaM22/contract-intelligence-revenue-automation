import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Contracts from './pages/Contracts';
import ContractDetails from './pages/ContractDetails';
import DocumentUpload from './pages/DocumentUpload';
import InvoiceManagement from './pages/InvoiceManagement';
import InvoiceDetails from './pages/InvoiceDetails';
import PurchaseOrders from './pages/PurchaseOrders';
import Payments from './pages/Payments';
import AIAssistant from './pages/AIAssistant';
import AgentActivity from './pages/AgentActivity';
import BusinessAnalytics from './pages/BusinessAnalytics';
import Notifications from './pages/Notifications';
import Settings from './pages/Settings';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Initializing workspace...
      </div>
    );
  }
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="contracts" element={<Contracts />} />
              <Route path="contracts/:id" element={<ContractDetails />} />
              <Route path="upload" element={<DocumentUpload />} />
              <Route path="invoices" element={<InvoiceManagement />} />
              <Route path="invoices/:id" element={<InvoiceDetails />} />
              <Route path="purchase-orders" element={<PurchaseOrders />} />
              <Route path="payments" element={<Payments />} />
              <Route path="assistant" element={<AIAssistant />} />
              <Route path="agents" element={<AgentActivity />} />
              <Route path="analytics" element={<BusinessAnalytics />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="settings" element={<Settings />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
