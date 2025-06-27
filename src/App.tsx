import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import HelpRequestForm from './pages/HelpRequestForm';
import Dashboard from './pages/Dashboard';
import CategoryPage from './pages/CategoryPage';
import UserProfile from './pages/UserProfile';
import { AuthProvider } from './contexts/AuthContext';
import { LocationProvider } from './contexts/LocationContext';

function App() {
  return (
    <AuthProvider>
      <LocationProvider>
        <Router>
          <div className="min-h-screen bg-gray-50">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/request-help" element={<HelpRequestForm />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/category/:category" element={<CategoryPage />} />
              <Route path="/profile" element={<UserProfile />} />
            </Routes>
          </div>
        </Router>
      </LocationProvider>
    </AuthProvider>
  );
}

export default App;