import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import LoadingSpinner from './LoadingSpinner';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  requireCompleteProfile?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  requireAuth = true,
  requireCompleteProfile = true
}) => {
  const { user, profile, isLoading, needsProfileCompletion } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isLoading) return; // Wait for auth to load

    // If authentication is required but user is not logged in
    if (requireAuth && !user) {
      navigate('/auth');
      return;
    }

    // If user is logged in but needs to complete profile
    if (requireAuth && user && requireCompleteProfile && needsProfileCompletion) {
      // Don't redirect if already on profile completion page
      if (window.location.pathname !== '/complete-profile') {
        navigate('/complete-profile');
        return;
      }
    }
  }, [user, profile, isLoading, needsProfileCompletion, requireAuth, requireCompleteProfile, navigate]);

  // Show loading while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // If auth is required but user is not logged in, don't render children
  if (requireAuth && !user) {
    return null;
  }

  // If profile completion is required but not complete, don't render children
  // (except on the profile completion page itself)
  if (requireAuth && user && requireCompleteProfile && needsProfileCompletion && window.location.pathname !== '/complete-profile') {
    return null;
  }

  return <>{children}</>;
};

export default ProtectedRoute;