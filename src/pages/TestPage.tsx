import React from 'react';
import Header from '../components/Header';
import TestUserProfile from '../components/TestUserProfile';
import BackgroundElements from '../components/BackgroundElements';

const TestPage: React.FC = () => {
  return (
    <div className="min-h-screen relative">
      <BackgroundElements variant="default" />
      <Header />
      
      <div className="pt-24 pb-12 relative z-10">
        <TestUserProfile />
      </div>
    </div>
  );
};

export default TestPage;