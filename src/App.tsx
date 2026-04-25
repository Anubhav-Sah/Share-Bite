import React, { ReactNode } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import Navbar from './components/layout/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Browse from './pages/receiver/Browse';
import MyReservations from './pages/receiver/MyReservations';
import DonorDashboard from './pages/donor/Dashboard';
import AddFood from './pages/donor/AddFood';
import EditFood from './pages/donor/EditFood';

function ProtectedRoute({ children, role }: { children: ReactNode, role?: 'donor' | 'receiver' }) {
  const { user, profile, loading } = useAuth();

  if (loading) return (
    <div className="flex items-center justify-center h-screen bg-slate-50">
      <div className="animate-spin rounded-full h-8 w-8 border-4 border-slate-200 border-t-emerald-600"></div>
    </div>
  );
  if (!user) return <Navigate to="/login" />;
  if (role && profile?.role !== role) return <Navigate to="/" />;

  return <>{children}</>;
}

function AppContent() {
  const { loading } = useAuth();

  if (loading) return (
    <div className="flex items-center justify-center h-screen bg-slate-50">
      <div className="animate-spin rounded-full h-8 w-8 border-4 border-slate-200 border-t-emerald-600"></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-emerald-600 selection:text-white">
      <Navbar />
      <main className="container mx-auto px-6 py-12">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          {/* Receiver Routes */}
          <Route path="/browse" element={<Browse />} />
          <Route path="/my-reservations" element={
            <ProtectedRoute role="receiver">
              <MyReservations />
            </ProtectedRoute>
          } />

          {/* Donor Routes */}
          <Route path="/donor" element={
            <ProtectedRoute role="donor">
              <DonorDashboard />
            </ProtectedRoute>
          } />
          <Route path="/donor/edit/:id" element={
            <ProtectedRoute role="donor">
              <EditFood />
            </ProtectedRoute>
          } />
          <Route path="/donor/add" element={
            <ProtectedRoute role="donor">
              <AddFood />
            </ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}
