import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import { PaymentProvider } from './contexts/PaymentContext';
import Header from './components/Layout/Header';
import Footer from './components/Layout/Footer';
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import PatientDashboard from './pages/patient/PatientDashboard';
import DoctorDashboard from './pages/doctor/DoctorDashboard';
import Patients from './pages/doctor/Patients';
import PatientDetail from './pages/doctor/PatientDetail';
import Schedule from './pages/doctor/Schedule';
import Availability from './pages/doctor/Availability';
import Prescriptions from './pages/doctor/Prescriptions';
import MedicalRecords from './pages/patient/MedicalRecords';
import FindDoctors from './pages/FindDoctors';
import BookAppointment from './pages/BookAppointment';
import Appointments from './pages/Appointments';
import Messages from './pages/Messages';
// Lazy-load to avoid loading simple-peer until needed
const VideoConsultation = lazy(() => import('./components/VideoCall/VideoConsultation'));
import Payment from './pages/Payment';
import PaymentSuccess from './pages/PaymentSuccess';
import PaymentHistory from './pages/PaymentHistory';
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageDoctors from './pages/admin/ManageDoctors';
import ManagePatients from './pages/admin/ManagePatients';
import Consultations from './pages/admin/Consultations';
import SymptomChecker from './pages/SymptomChecker';

// Create a client
const queryClient = new QueryClient();

// Protected Route Component
const ProtectedRoute = ({ children, requiredUserType }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredUserType && user?.userType !== requiredUserType) {
    return <Navigate to="/" replace />;
  }

  return children;
};

// Main App Layout
const AppLayout = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
};

function InnerApp() {
  const location = useLocation();
  const hideChrome = ['/login', '/register', '/forgot-password'].includes(location.pathname);

  if (hideChrome) {
    return (
      <main className="min-h-screen bg-gray-50">
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            {/* Catch all route */}
            <Route 
              path="*" 
              element={
                <div className="min-h-screen flex items-center justify-center">
                  <div className="text-center">
                    <h1 className="text-4xl font-bold text-gray-900 mb-4">404</h1>
                    <p className="text-gray-600">Page not found</p>
                  </div>
                </div>
              } 
            />
          </Routes>
        </Suspense>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="flex-1">
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            {/* Protected Routes */}
            <Route 
              path="/patient/dashboard" 
              element={
                <ProtectedRoute requiredUserType="patient">
                  <PatientDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/doctor/dashboard" 
              element={
                <ProtectedRoute requiredUserType="doctor">
                  <DoctorDashboard />
                </ProtectedRoute>
              } 
            />
            {/* Doctor-specific routes */}
            <Route
              path="/doctor/patients"
              element={
                <ProtectedRoute requiredUserType="doctor">
                  <Patients />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor/patients/:id"
              element={
                <ProtectedRoute requiredUserType="doctor">
                  <PatientDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor/schedule"
              element={
                <ProtectedRoute requiredUserType="doctor">
                  <Schedule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor/availability"
              element={
                <ProtectedRoute requiredUserType="doctor">
                  <Availability />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor/prescriptions"
              element={
                <ProtectedRoute requiredUserType="doctor">
                  <Prescriptions />
                </ProtectedRoute>
              }
            />
            <Route 
              path="/medical-records" 
              element={
                <ProtectedRoute requiredUserType="patient">
                  <MedicalRecords />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/find-doctors" 
              element={
                <ProtectedRoute>
                  <FindDoctors />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/book-appointment/:doctorId" 
              element={
                <ProtectedRoute requiredUserType="patient">
                  <BookAppointment />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/appointments" 
              element={
                <ProtectedRoute>
                  <Appointments />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/messages" 
              element={
                <ProtectedRoute>
                  <Messages />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/symptom-checker" 
              element={
                <ProtectedRoute requiredUserType="patient">
                  <SymptomChecker />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/consultation/:appointmentId" 
              element={
                <ProtectedRoute>
                  <VideoConsultation />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/payment" 
              element={
                <ProtectedRoute requiredUserType="patient">
                  <Payment />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/payment-success" 
              element={
                <ProtectedRoute requiredUserType="patient">
                  <PaymentSuccess />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/payment-history" 
              element={
                <ProtectedRoute>
                  <PaymentHistory />
                </ProtectedRoute>
              } 
            />

            {/* Admin routes */}
            <Route 
              path="/admin/dashboard" 
              element={
                <ProtectedRoute requiredUserType="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/doctors" 
              element={
                <ProtectedRoute requiredUserType="admin">
                  <ManageDoctors />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/patients" 
              element={
                <ProtectedRoute requiredUserType="admin">
                  <ManagePatients />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/consultations" 
              element={
                <ProtectedRoute requiredUserType="admin">
                  <Consultations />
                </ProtectedRoute>
              } 
            />
            
            {/* Catch all route */}
            <Route 
              path="*" 
              element={
                <div className="min-h-screen flex items-center justify-center">
                  <div className="text-center">
                    <h1 className="text-4xl font-bold text-gray-900 mb-4">404</h1>
                    <p className="text-gray-600">Page not found</p>
                  </div>
                </div>
              } 
            />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SocketProvider>
          <PaymentProvider>
            <Router>
              <InnerApp />
              <Toaster position="top-right" />
            </Router>
          </PaymentProvider>
        </SocketProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
