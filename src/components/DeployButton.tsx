import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Rocket, CheckCircle, AlertTriangle, Loader } from 'lucide-react';

interface DeployButtonProps {
  onDeploy: () => void;
  isDeploying: boolean;
  deployStatus: 'idle' | 'deploying' | 'success' | 'error';
  deployUrl?: string;
  errorMessage?: string;
}

const DeployButton: React.FC<DeployButtonProps> = ({
  onDeploy,
  isDeploying,
  deployStatus,
  deployUrl,
  errorMessage
}) => {
  return (
    <div className="flex flex-col items-center">
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onDeploy}
        disabled={isDeploying || deployStatus === 'success'}
        className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 dark:from-dark-interactive-secondary dark:to-dark-interactive-secondary dark:hover:from-dark-interactive-secondaryHover dark:hover:to-dark-interactive-secondaryHover text-white px-6 py-3 rounded-lg font-medium transition-all duration-200 flex items-center space-x-2 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {deployStatus === 'deploying' ? (
          <>
            <Loader className="h-5 w-5 animate-spin" />
            <span>Deploying...</span>
          </>
        ) : deployStatus === 'success' ? (
          <>
            <CheckCircle className="h-5 w-5" />
            <span>Deployed Successfully</span>
          </>
        ) : (
          <>
            <Rocket className="h-5 w-5" />
            <span>Deploy to Netlify</span>
          </>
        )}
      </motion.button>
      
      {deployStatus === 'success' && deployUrl && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 text-center"
        >
          <p className="text-green-600 dark:text-dark-status-success font-medium mb-2">
            Your site is live!
          </p>
          <a 
            href={deployUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-dark-interactive-secondary hover:text-blue-800 dark:hover:text-dark-interactive-secondaryHover underline"
          >
            {deployUrl}
          </a>
        </motion.div>
      )}
      
      {deployStatus === 'error' && errorMessage && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 p-3 bg-red-50 dark:bg-dark-bg-secondary border border-red-200 dark:border-dark-status-error/30 rounded-lg text-red-700 dark:text-dark-status-error flex items-start space-x-2"
        >
          <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </motion.div>
      )}
    </div>
  );
};

export default DeployButton;