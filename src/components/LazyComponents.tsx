import { lazy } from 'react';

// Lazy load heavy components to improve initial load time
export const LazyInteractiveMap = lazy(() => import('./InteractiveMap'));
export const LazyIndiaMap = lazy(() => import('./IndiaMap'));
export const LazyAIVerification = lazy(() => import('./AIVerification'));
export const LazyVolunteerDonation = lazy(() => import('./VolunteerDonation'));

// Loading fallback component
export const MapLoadingFallback = () => (
  <div className="flex items-center justify-center h-64 bg-gray-50 rounded-2xl">
    <div className="text-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto mb-2"></div>
      <p className="text-gray-600">Loading map...</p>
    </div>
  </div>
);

export const ComponentLoadingFallback = () => (
  <div className="flex items-center justify-center h-32 bg-gray-50 rounded-lg">
    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500"></div>
  </div>
);