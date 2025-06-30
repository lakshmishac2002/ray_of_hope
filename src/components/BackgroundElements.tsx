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
          <div className={`fixed inset-0 overflow-hidden pointer-events-none z-0 ${className}`}>
            {/* Enhanced radial gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-orange-100/60 via-yellow-100/40 to-orange-200/50" />
            
            {/* More visible floating geometric shapes */}
            {Array.from({ length: 8 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute rounded-full bg-gradient-to-br from-yellow-300/20 to-orange-300/25 blur-2xl"
                style={{
                  width: Math.random() * 300 + 150,
                  height: Math.random() * 300 + 150,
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

            {/* Enhanced sun rays pattern */}
            <div className="absolute inset-0 opacity-20">
              <svg width="100%" height="100%" viewBox="0 0 1000 1000" className="absolute inset-0">
                <defs>
                  <radialGradient id="sunRays" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.3" />
                    <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#d97706" stopOpacity="0.1" />
                  </radialGradient>
                  <linearGradient id="rayGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.4" />
                    <stop offset="50%" stopColor="#fbbf24" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.2" />
                  </linearGradient>
                </defs>
                {Array.from({ length: 24 }).map((_, i) => {
                  const angle = (i * 15) * (Math.PI / 180);
                  const x1 = 500 + Math.cos(angle) * 200;
                  const y1 = 500 + Math.sin(angle) * 200;
                  const x2 = 500 + Math.cos(angle) * 450;
                  const y2 = 500 + Math.sin(angle) * 450;
                  return (
                    <motion.line
                      key={i}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="url(#rayGradient)"
                      strokeWidth="3"
                      opacity="0.6"
                      animate={{
                        opacity: [0.3, 0.8, 0.3],
                        strokeWidth: [2, 4, 2],
                      }}
                      transition={{
                        duration: 4,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: i * 0.1,
                      }}
                    />
                  );
                })}
              </svg>
            </div>

            {/* Floating sparkles */}
            {Array.from({ length: 12 }).map((_, i) => (
              <motion.div
                key={`sparkle-${i}`}
                className="absolute w-2 h-2 bg-yellow-400/60 rounded-full"
                style={{
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                }}
                animate={{
                  scale: [0, 1, 0],
                  opacity: [0, 1, 0],
                  rotate: [0, 180, 360],
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.3,
                }}
              />
            ))}
          </div>
        );

      case 'auth':
        return (
          <div className={`fixed inset-0 overflow-hidden pointer-events-none z-0 ${className}`}>
            {/* Enhanced gradient background */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-100/40 via-purple-100/30 to-orange-100/45" />
            
            {/* More visible animated circles */}
            {Array.from({ length: 6 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute rounded-full"
                style={{
                  background: `radial-gradient(circle, ${
                    i % 2 === 0 
                      ? 'rgba(251, 191, 36, 0.15)' 
                      : 'rgba(59, 130, 246, 0.12)'
                  } 0%, transparent 70%)`,
                  width: Math.random() * 400 + 200,
                  height: Math.random() * 400 + 200,
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                }}
                animate={{
                  scale: [1, 1.3, 1],
                  opacity: [0.4, 0.7, 0.4],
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

            {/* Enhanced grid pattern */}
            <div className="absolute inset-0 opacity-10">
              <svg width="100%" height="100%" className="absolute inset-0">
                <defs>
                  <pattern id="authGrid" width="60" height="60" patternUnits="userSpaceOnUse">
                    <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#f59e0b" strokeWidth="1"/>
                    <circle cx="30" cy="30" r="2" fill="#f59e0b" opacity="0.5"/>
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#authGrid)" />
              </svg>
            </div>

            {/* Floating geometric shapes */}
            {Array.from({ length: 8 }).map((_, i) => (
              <motion.div
                key={`shape-${i}`}
                className={`absolute ${
                  i % 3 === 0 ? 'rounded-full' : 
                  i % 3 === 1 ? 'rounded-lg rotate-45' : 
                  'rounded-full'
                } bg-gradient-to-br from-orange-200/20 to-blue-200/15`}
                style={{
                  width: Math.random() * 60 + 20,
                  height: Math.random() * 60 + 20,
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                }}
                animate={{
                  y: [0, -20, 0],
                  x: [0, 15, 0],
                  rotate: [0, 360],
                  scale: [1, 1.2, 1],
                }}
                transition={{
                  duration: 12 + i * 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 1,
                }}
              />
            ))}
          </div>
        );

      case 'dashboard':
        return (
          <div className={`fixed inset-0 overflow-hidden pointer-events-none z-0 ${className}`}>
            {/* Enhanced gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-gray-100/50 via-blue-100/35 to-green-100/40" />
            
            {/* Data visualization elements */}
            {Array.from({ length: 8 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute"
                style={{
                  left: `${10 + i * 12}%`,
                  top: `${10 + Math.random() * 80}%`,
                }}
                animate={{
                  y: [0, -25, 0],
                  opacity: [0.2, 0.5, 0.2],
                  scale: [1, 1.1, 1],
                }}
                transition={{
                  duration: 8 + i * 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 1,
                }}
              >
                <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-orange-300/25 to-yellow-300/20 backdrop-blur-sm border border-orange-200/30" />
              </motion.div>
            ))}

            {/* Enhanced network connection lines */}
            <svg className="absolute inset-0 w-full h-full opacity-15">
              <defs>
                <linearGradient id="connectionLine" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.4" />
                  <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.2" />
                </linearGradient>
              </defs>
              {Array.from({ length: 12 }).map((_, i) => (
                <motion.line
                  key={i}
                  x1={`${Math.random() * 100}%`}
                  y1={`${Math.random() * 100}%`}
                  x2={`${Math.random() * 100}%`}
                  y2={`${Math.random() * 100}%`}
                  stroke="url(#connectionLine)"
                  strokeWidth="2"
                  animate={{
                    opacity: [0.2, 0.6, 0.2],
                    strokeWidth: [1, 3, 1],
                  }}
                  transition={{
                    duration: 5,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: i * 0.5,
                  }}
                />
              ))}
            </svg>

            {/* Floating data points */}
            {Array.from({ length: 15 }).map((_, i) => (
              <motion.div
                key={`datapoint-${i}`}
                className="absolute w-3 h-3 rounded-full bg-gradient-to-br from-blue-400/40 to-green-400/30"
                style={{
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                }}
                animate={{
                  scale: [0.5, 1.2, 0.5],
                  opacity: [0.3, 0.8, 0.3],
                }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.2,
                }}
              />
            ))}
          </div>
        );

      case 'emergency':
        return (
          <div className={`fixed inset-0 overflow-hidden pointer-events-none z-0 ${className}`}>
            {/* Enhanced emergency gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-red-100/40 via-orange-100/35 to-yellow-100/45" />
            
            {/* More visible pulsing emergency indicators */}
            {Array.from({ length: 6 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute rounded-full bg-gradient-to-br from-red-300/25 to-orange-300/20 border border-red-200/30"
                style={{
                  width: 120 + i * 40,
                  height: 120 + i * 40,
                  left: `${15 + i * 15}%`,
                  top: `${15 + i * 12}%`,
                }}
                animate={{
                  scale: [1, 1.4, 1],
                  opacity: [0.3, 0.7, 0.3],
                }}
                transition={{
                  duration: 2.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.4,
                }}
              />
            ))}

            {/* Enhanced alert wave pattern */}
            <div className="absolute inset-0 opacity-20">
              <svg width="100%" height="100%" viewBox="0 0 1000 1000">
                <defs>
                  <radialGradient id="alertWave" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity="0.5" />
                    <stop offset="50%" stopColor="#f97316" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.2" />
                  </radialGradient>
                </defs>
                {Array.from({ length: 8 }).map((_, i) => (
                  <motion.circle
                    key={i}
                    cx="500"
                    cy="500"
                    r={80 + i * 60}
                    fill="none"
                    stroke="url(#alertWave)"
                    strokeWidth="3"
                    opacity={0.8 - i * 0.1}
                    animate={{
                      r: [80 + i * 60, 120 + i * 60, 80 + i * 60],
                      opacity: [0.8 - i * 0.1, 0.4 - i * 0.05, 0.8 - i * 0.1],
                    }}
                    transition={{
                      duration: 3,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: i * 0.3,
                    }}
                  />
                ))}
              </svg>
            </div>

            {/* Emergency flash indicators */}
            {Array.from({ length: 10 }).map((_, i) => (
              <motion.div
                key={`flash-${i}`}
                className="absolute w-4 h-4 bg-red-400/50 rounded-full"
                style={{
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                }}
                animate={{
                  scale: [0, 1.5, 0],
                  opacity: [0, 1, 0],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.2,
                }}
              />
            ))}
          </div>
        );

      default:
        return (
          <div className={`fixed inset-0 overflow-hidden pointer-events-none z-0 ${className}`}>
            {/* Enhanced default background */}
            <div className="absolute inset-0 bg-gradient-to-br from-gray-100/45 via-blue-100/30 to-orange-100/40" />
            
            {/* More visible floating elements */}
            {Array.from({ length: 6 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute rounded-full bg-gradient-to-br from-orange-200/25 to-yellow-200/20 blur-xl"
                style={{
                  width: Math.random() * 250 + 120,
                  height: Math.random() * 250 + 120,
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                }}
                animate={{
                  y: [0, -20, 0],
                  x: [0, 15, 0],
                  scale: [1, 1.15, 1],
                }}
                transition={{
                  duration: 14 + i * 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 3,
                }}
              />
            ))}

            {/* Subtle pattern overlay */}
            <div className="absolute inset-0 opacity-8">
              <svg width="100%" height="100%" className="absolute inset-0">
                <defs>
                  <pattern id="defaultPattern" width="80" height="80" patternUnits="userSpaceOnUse">
                    <circle cx="40" cy="40" r="2" fill="#f59e0b" opacity="0.3"/>
                    <circle cx="20" cy="20" r="1" fill="#3b82f6" opacity="0.2"/>
                    <circle cx="60" cy="60" r="1" fill="#10b981" opacity="0.2"/>
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#defaultPattern)" />
              </svg>
            </div>
          </div>
        );
    }
  };

  return getBackgroundPattern();
};

export default BackgroundElements;