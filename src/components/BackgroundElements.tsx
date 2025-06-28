import React from 'react';
import { motion } from 'framer-motion';

interface BackgroundElementsProps {
  variant?: 'default' | 'hero' | 'auth' | 'dashboard' | 'emergency';
  className?: string;
}

const BackgroundElements: React.FC<BackgroundElementsProps> = ({ 
  variant = 'default', 
  className = '' 
}) => {
  const getBackgroundPattern = () => {
    switch (variant) {
      case 'hero':
        return (
          <div className={`fixed inset-0 overflow-hidden pointer-events-none ${className}`}>
            {/* Radial gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-orange-50/30 via-yellow-50/20 to-orange-100/30" />
            
            {/* Floating geometric shapes */}
            {Array.from({ length: 8 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute rounded-full bg-gradient-to-br from-yellow-200/10 to-orange-200/15 blur-xl"
                style={{
                  width: Math.random() * 300 + 100,
                  height: Math.random() * 300 + 100,
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                }}
                animate={{
                  y: [0, -30, 0],
                  x: [0, 20, 0],
                  scale: [1, 1.2, 1],
                  rotate: [0, 180, 360],
                }}
                transition={{
                  duration: 15 + i * 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 2,
                }}
              />
            ))}

            {/* Sun rays pattern */}
            <div className="absolute inset-0 opacity-5">
              <svg width="100%" height="100%" viewBox="0 0 1000 1000" className="absolute inset-0">
                <defs>
                  <radialGradient id="sunRays" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.1" />
                    <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.05" />
                    <stop offset="100%" stopColor="#d97706" stopOpacity="0" />
                  </radialGradient>
                </defs>
                {Array.from({ length: 24 }).map((_, i) => {
                  const angle = (i * 15) * (Math.PI / 180);
                  const x1 = 500 + Math.cos(angle) * 200;
                  const y1 = 500 + Math.sin(angle) * 200;
                  const x2 = 500 + Math.cos(angle) * 450;
                  const y2 = 500 + Math.sin(angle) * 450;
                  return (
                    <line
                      key={i}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="url(#sunRays)"
                      strokeWidth="2"
                      opacity="0.3"
                    />
                  );
                })}
              </svg>
            </div>
          </div>
        );

      case 'auth':
        return (
          <div className={`fixed inset-0 overflow-hidden pointer-events-none ${className}`}>
            {/* Soft gradient background */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-50/20 via-purple-50/15 to-orange-50/25" />
            
            {/* Animated circles */}
            {Array.from({ length: 6 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute rounded-full"
                style={{
                  background: `radial-gradient(circle, ${
                    i % 2 === 0 
                      ? 'rgba(251, 191, 36, 0.08)' 
                      : 'rgba(59, 130, 246, 0.06)'
                  } 0%, transparent 70%)`,
                  width: Math.random() * 400 + 200,
                  height: Math.random() * 400 + 200,
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                }}
                animate={{
                  scale: [1, 1.3, 1],
                  opacity: [0.3, 0.6, 0.3],
                  rotate: [0, 360],
                }}
                transition={{
                  duration: 20 + i * 3,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 1.5,
                }}
              />
            ))}

            {/* Subtle grid pattern */}
            <div className="absolute inset-0 opacity-[0.02]">
              <svg width="100%" height="100%" className="absolute inset-0">
                <defs>
                  <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
                    <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#000" strokeWidth="1"/>
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />
              </svg>
            </div>
          </div>
        );

      case 'dashboard':
        return (
          <div className={`fixed inset-0 overflow-hidden pointer-events-none ${className}`}>
            {/* Clean gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-gray-50/40 via-blue-50/20 to-green-50/30" />
            
            {/* Floating data visualization elements */}
            {Array.from({ length: 5 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute"
                style={{
                  left: `${20 + i * 20}%`,
                  top: `${10 + Math.random() * 80}%`,
                }}
                animate={{
                  y: [0, -20, 0],
                  opacity: [0.1, 0.3, 0.1],
                }}
                transition={{
                  duration: 8 + i * 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 1,
                }}
              >
                <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-orange-200/10 to-yellow-200/15 backdrop-blur-sm" />
              </motion.div>
            ))}

            {/* Network connection lines */}
            <svg className="absolute inset-0 w-full h-full opacity-[0.03]">
              <defs>
                <linearGradient id="connectionLine" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.1" />
                </linearGradient>
              </defs>
              {Array.from({ length: 8 }).map((_, i) => (
                <line
                  key={i}
                  x1={`${Math.random() * 100}%`}
                  y1={`${Math.random() * 100}%`}
                  x2={`${Math.random() * 100}%`}
                  y2={`${Math.random() * 100}%`}
                  stroke="url(#connectionLine)"
                  strokeWidth="1"
                />
              ))}
            </svg>
          </div>
        );

      case 'emergency':
        return (
          <div className={`fixed inset-0 overflow-hidden pointer-events-none ${className}`}>
            {/* Emergency gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-red-50/20 via-orange-50/15 to-yellow-50/25" />
            
            {/* Pulsing emergency indicators */}
            {Array.from({ length: 4 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute rounded-full bg-gradient-to-br from-red-200/10 to-orange-200/15"
                style={{
                  width: 150 + i * 50,
                  height: 150 + i * 50,
                  left: `${20 + i * 20}%`,
                  top: `${20 + i * 15}%`,
                }}
                animate={{
                  scale: [1, 1.5, 1],
                  opacity: [0.2, 0.5, 0.2],
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.5,
                }}
              />
            ))}

            {/* Alert wave pattern */}
            <div className="absolute inset-0 opacity-[0.04]">
              <svg width="100%" height="100%" viewBox="0 0 1000 1000">
                <defs>
                  <radialGradient id="alertWave" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity="0.3" />
                    <stop offset="50%" stopColor="#f97316" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.1" />
                  </radialGradient>
                </defs>
                {Array.from({ length: 6 }).map((_, i) => (
                  <circle
                    key={i}
                    cx="500"
                    cy="500"
                    r={100 + i * 80}
                    fill="none"
                    stroke="url(#alertWave)"
                    strokeWidth="2"
                    opacity={0.6 - i * 0.1}
                  />
                ))}
              </svg>
            </div>
          </div>
        );

      default:
        return (
          <div className={`fixed inset-0 overflow-hidden pointer-events-none ${className}`}>
            {/* Default subtle background */}
            <div className="absolute inset-0 bg-gradient-to-br from-gray-50/30 via-blue-50/20 to-orange-50/25" />
            
            {/* Gentle floating elements */}
            {Array.from({ length: 4 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute rounded-full bg-gradient-to-br from-orange-100/10 to-yellow-100/15 blur-2xl"
                style={{
                  width: Math.random() * 200 + 100,
                  height: Math.random() * 200 + 100,
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                }}
                animate={{
                  y: [0, -15, 0],
                  x: [0, 10, 0],
                  scale: [1, 1.1, 1],
                }}
                transition={{
                  duration: 12 + i * 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 3,
                }}
              />
            ))}
          </div>
        );
    }
  };

  return getBackgroundPattern();
};

export default BackgroundElements;