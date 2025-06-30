import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import HelpRequestForm from './pages/HelpRequestForm';
import Dashboard from './pages/Dashboard';
import CategoryPage from './pages/CategoryPage';
import UserProfile from './pages/UserProfile';
import AdminDashboard from './pages/AdminDashboard';
import ProfileCompletion from './pages/ProfileCompletion';
import TestPage from './pages/TestPage';
import DeployPage from './pages/DeployPage';
import { AuthProvider } from './contexts/AuthContext';
import { LocationProvider } from './contexts/LocationContext';
import { ThemeProvider } from './contexts/ThemeContext';
import ErrorBoundary from './components/ErrorBoundary';
import ProtectedRoute from './components/ProtectedRoute';
import { useRealTimeStore } from './lib/realTimeStore';

function App() {
  // Initialize the real-time store when the app loads
  const { initialize } = useRealTimeStore();
  
  useEffect(() => {
    // Initialize real-time data synchronization
    initialize().catch(error => {
      console.error('Failed to initialize real-time store:', error);
    });
  }, [initialize]);

  return (
    <ThemeProvider>
      <AuthProvider>
        <LocationProvider>
          <Router>
            <ErrorBoundary>
              <div className="min-h-screen bg-gray-50 dark:bg-dark-bg-primary transition-colors duration-200">
                <Routes>
                  <Route path="/" element={
                    <ErrorBoundary>
                      <LandingPage />
                    </ErrorBoundary>
                  } />
                  <Route path="/auth" element={
                    <ErrorBoundary>
                      <AuthPage />
                    </ErrorBoundary>
                  } />
                  <Route path="/request-help" element={
                    <ErrorBoundary>
                      <ProtectedRoute requireCompleteProfile={false}>
                        <HelpRequestForm />
                      </ProtectedRoute>
                    </ErrorBoundary>
                  } />
                  <Route path="/dashboard" element={
                    <ErrorBoundary>
                      <ProtectedRoute>
                        <Dashboard />
                      </ProtectedRoute>
                    </ErrorBoundary>
                  } />
                  <Route path="/category/:category" element={
                    <ErrorBoundary>
                      <CategoryPage />
                    </ErrorBoundary>
                  } />
                  <Route path="/profile" element={
                    <ErrorBoundary>
                      <ProtectedRoute>
                        <UserProfile />
                      </ProtectedRoute>
                    </ErrorBoundary>
                  } />
                  <Route path="/complete-profile" element={
                    <ErrorBoundary>
                      <ProtectedRoute requireCompleteProfile={false}>
                        <ProfileCompletion />
                      </ProtectedRoute>
                    </ErrorBoundary>
                  } />
                  <Route path="/admin" element={
                    <ErrorBoundary>
                      <ProtectedRoute>
                        <AdminDashboard />
                      </ProtectedRoute>
                    </ErrorBoundary>
                  } />
                  <Route path="/deploy" element={
                    <ErrorBoundary>
                      <DeployPage />
                    </ErrorBoundary>
                  } />
                  <Route path="/test" element={
                    <ErrorBoundary>
                      <TestPage />
                    </ErrorBoundary>
                  } />
                </Routes>
              </div>
            </ErrorBoundary>
          </Router>
        </LocationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;