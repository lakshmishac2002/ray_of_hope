import { lazy, Suspense } from 'react';
import React from 'react';

// Lazy load heavy components to improve initial load time
export const LazyInteractiveMap = lazy(() => 
  import('./InteractiveMap').catch(error => {
    console.error('Failed to load InteractiveMap:', error);
    return { default: () => <MapErrorFallback /> };
  })
);

export const LazyIndiaMap = lazy(() => 
  import('./IndiaMap').catch(error => {
    console.error('Failed to load IndiaMap:', error);
    return { default: () => <MapErrorFallback /> };
  })
);

export const LazyAIVerification = lazy(() => 
  import('./AIVerification').catch(error => {
    console.error('Failed to load AIVerification:', error);
    return { default: () => <ComponentErrorFallback /> };
  })
);

export const LazyVolunteerDonation = lazy(() => 
  import('./VolunteerDonation').catch(error => {
    console.error('Failed to load VolunteerDonation:', error);
    return { default: () => <ComponentErrorFallback /> };
  })
);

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

// Error fallback components
const MapErrorFallback = () => (
  <div className="flex items-center justify-center h-64 bg-red-50 rounded-2xl border border-red-200">
    <div className="text-center">
      <div className="text-red-500 mb-2">⚠️</div>
      <p className="text-red-700 font-medium">Map failed to load</p>
      <p className="text-red-600 text-sm">Please refresh the page to try again</p>
    </div>
  </div>
);

const ComponentErrorFallback = () => (
  <div className="flex items-center justify-center h-32 bg-red-50 rounded-lg border border-red-200">
    <div className="text-center">
      <div className="text-red-500 mb-1">⚠️</div>
      <p className="text-red-700 text-sm">Component failed to load</p>
    </div>
  </div>
);

// Safe Suspense wrapper
export const SafeSuspense: React.FC<{ 
  children: React.ReactNode; 
  fallback?: React.ReactNode;
}> = ({ children, fallback = <ComponentLoadingFallback /> }) => (
  <Suspense fallback={fallback}>
    {children}
  </Suspense>
);