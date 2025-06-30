import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Rocket, 
  Globe, 
  Code, 
  Server, 
  CheckCircle, 
  AlertTriangle,
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import Header from '../components/Header';
import DeployButton from '../components/DeployButton';
import ViewportAnimation from '../components/ViewportAnimation';
import BackgroundElements from '../components/BackgroundElements';
import { getDeploymentStatus } from '../lib/deploymentService';

const DeployPage: React.FC = () => {
  const [isDeploying, setIsDeploying] = useState(false);
  const [deployStatus, setDeployStatus] = useState<'idle' | 'deploying' | 'success' | 'error'>('idle');
  const [deployUrl, setDeployUrl] = useState<string | undefined>();
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [deployId, setDeployId] = useState<string | undefined>();
  const [isPolling, setIsPolling] = useState(false);

  const handleDeploy = async () => {
    setIsDeploying(true);
    setDeployStatus('deploying');
    setErrorMessage(undefined);
    
    try {
      // This will be handled by the deploy action in the artifact
      // The actual deployment logic happens in the Bolt artifact system
      console.log('Deployment started');
    } catch (error: any) {
      console.error('Deployment error:', error);
      setDeployStatus('error');
      setErrorMessage(error.message || 'An error occurred during deployment');
    }
  };

  const checkDeploymentStatus = async () => {
    if (!deployId) return;
    
    try {
      setIsPolling(true);
      const status = await getDeploymentStatus({ id: deployId });
      
      if (status.state === 'ready') {
        setDeployStatus('success');
        setDeployUrl(status.deploy_url);
        setIsPolling(false);
      } else if (status.state === 'error') {
        setDeployStatus('error');
        setErrorMessage(status.error_message || 'Deployment failed');
        setIsPolling(false);
      } else {
        // Still in progress, continue polling
        setTimeout(checkDeploymentStatus, 5000);
      }
    } catch (error: any) {
      console.error('Error checking deployment status:', error);
      setErrorMessage(error.message || 'Failed to check deployment status');
      setIsPolling(false);
    }
  };

  // This effect will be triggered when deployId is set by the artifact
  React.useEffect(() => {
    if (deployId && deployStatus === 'deploying' && !isPolling) {
      checkDeploymentStatus();
    }
  }, [deployId, deployStatus, isPolling]);

  return (
    <div className="min-h-screen relative">
      <BackgroundElements variant="default" />
      <Header />
      
      <div className="pt-24 pb-12 relative z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header Section */}
          <ViewportAnimation animationType="fadeUp">
            <div className="text-center mb-12">
              <div className="inline-flex items-center justify-center p-3 bg-blue-100 dark:bg-dark-bg-secondary rounded-full mb-4">
                <Rocket className="h-8 w-8 text-blue-600 dark:text-dark-interactive-secondary" />
              </div>
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-dark-text-primary mb-4">
                Deploy Your Ray of Hope
              </h1>
              <p className="text-xl text-gray-600 dark:text-dark-text-secondary max-w-3xl mx-auto">
                Share your community support platform with the world by deploying to Netlify
              </p>
            </div>
          </ViewportAnimation>

          {/* Deployment Card */}
          <ViewportAnimation animationType="fadeUp" delay={0.2}>
            <div className="bg-white/90 dark:bg-dark-bg-secondary backdrop-blur-sm rounded-2xl shadow-lg p-8 border border-gray-100 dark:border-dark-border-subtle mb-8">
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-dark-text-primary mb-4">
                  Ready to Go Live?
                </h2>
                <p className="text-gray-600 dark:text-dark-text-secondary mb-6">
                  With one click, your Ray of Hope platform will be deployed to Netlify and accessible worldwide.
                </p>
                
                <DeployButton 
                  onDeploy={handleDeploy}
                  isDeploying={isDeploying}
                  deployStatus={deployStatus}
                  deployUrl={deployUrl}
                  errorMessage={errorMessage}
                />
              </div>
              
              {/* Deployment Steps */}
              <div className="mt-8 pt-8 border-t border-gray-200 dark:border-dark-border-subtle">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-text-primary mb-4">
                  Deployment Process
                </h3>
                
                <div className="space-y-6">
                  {[
                    { 
                      step: 1, 
                      title: 'Build Application', 
                      description: 'Optimizing and bundling your application for production',
                      icon: Code,
                      status: deployStatus === 'idle' ? 'pending' : 'complete'
                    },
                    { 
                      step: 2, 
                      title: 'Upload to Netlify', 
                      description: 'Securely transferring your application to Netlify servers',
                      icon: Server,
                      status: deployStatus === 'idle' || deployStatus === 'deploying' ? 'pending' : 'complete'
                    },
                    { 
                      step: 3, 
                      title: 'Configure Domain', 
                      description: 'Setting up your application on a public domain',
                      icon: Globe,
                      status: deployStatus === 'success' ? 'complete' : 'pending'
                    }
                  ].map((step) => {
                    const Icon = step.icon;
                    return (
                      <div key={step.step} className="flex items-start space-x-4">
                        <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                          step.status === 'complete' 
                            ? 'bg-green-100 dark:bg-dark-status-success/20' 
                            : 'bg-gray-100 dark:bg-dark-bg-highlight'
                        }`}>
                          {step.status === 'complete' ? (
                            <CheckCircle className="h-5 w-5 text-green-600 dark:text-dark-status-success" />
                          ) : (
                            <Icon className="h-5 w-5 text-gray-600 dark:text-dark-text-secondary" />
                          )}
                        </div>
                        <div className="flex-1">
                          <h4 className="text-lg font-medium text-gray-900 dark:text-dark-text-primary">
                            {step.title}
                          </h4>
                          <p className="text-gray-600 dark:text-dark-text-secondary">
                            {step.description}
                          </p>
                        </div>
                        {deployStatus === 'deploying' && step.status === 'pending' && (
                          <RefreshCw className="h-5 w-5 text-blue-500 dark:text-dark-interactive-secondary animate-spin" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </ViewportAnimation>

          {/* Deployment Benefits */}
          <ViewportAnimation animationType="fadeUp" delay={0.4}>
            <div className="bg-blue-50/80 dark:bg-dark-bg-secondary backdrop-blur-sm rounded-2xl p-8 border border-blue-100 dark:border-dark-border-subtle">
              <h3 className="text-xl font-semibold text-blue-900 dark:text-dark-interactive-secondary mb-6">
                Benefits of Deploying
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[
                  {
                    title: 'Global Reach',
                    description: 'Make your platform accessible to communities worldwide'
                  },
                  {
                    title: 'Always Available',
                    description: '24/7 availability with Netlify\'s reliable hosting'
                  },
                  {
                    title: 'Fast Loading',
                    description: 'Optimized performance with global CDN distribution'
                  },
                  {
                    title: 'Secure Connection',
                    description: 'Automatic HTTPS for secure data transmission'
                  }
                ].map((benefit, index) => (
                  <div key={index} className="flex items-start space-x-3">
                    <div className="mt-1 text-blue-500 dark:text-dark-interactive-secondary">
                      <ArrowRight className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-medium text-blue-900 dark:text-dark-text-primary">
                        {benefit.title}
                      </h4>
                      <p className="text-blue-700 dark:text-dark-text-secondary text-sm">
                        {benefit.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="mt-6 p-4 bg-blue-100/80 dark:bg-dark-bg-tertiary rounded-lg">
                <div className="flex items-start space-x-3">
                  <AlertTriangle className="h-5 w-5 text-blue-700 dark:text-dark-interactive-secondary mt-0.5" />
                  <p className="text-sm text-blue-800 dark:text-dark-text-secondary">
                    Note: This deployment is for the frontend only. Your Supabase backend will continue to operate separately.
                  </p>
                </div>
              </div>
            </div>
          </ViewportAnimation>
        </div>
      </div>
    </div>
  );
};

export default DeployPage;