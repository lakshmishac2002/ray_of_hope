import React from 'react';
import { Clock, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';

interface StatusBadgeProps {
  status: 'pending' | 'in-progress' | 'completed' | 'cancelled';
  size?: 'sm' | 'md';
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const configs = {
    pending: {
      icon: Clock,
      text: 'Pending',
      className: 'bg-warning-100 text-warning-800 border-warning-200'
    },
    'in-progress': {
      icon: AlertTriangle,
      text: 'In Progress',
      className: 'bg-blue-100 text-blue-800 border-blue-200'
    },
    completed: {
      icon: CheckCircle,
      text: 'Completed',
      className: 'bg-success-100 text-success-800 border-success-200'
    },
    cancelled: {
      icon: XCircle,
      text: 'Cancelled',
      className: 'bg-gray-100 text-gray-800 border-gray-200'
    }
  };

  const config = configs[status];
  const Icon = config.icon;
  
  const sizeClasses = size === 'sm' 
    ? 'px-2 py-1 text-xs' 
    : 'px-3 py-1 text-sm';

  return (
    <span className={`inline-flex items-center space-x-1 rounded-full border font-medium ${config.className} ${sizeClasses}`}>
      <Icon className={`${size === 'sm' ? 'h-3 w-3' : 'h-4 w-4'}`} />
      <span>{config.text}</span>
    </span>
  );
};

export default StatusBadge;