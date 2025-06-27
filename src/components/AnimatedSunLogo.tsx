import React from 'react';
import { motion } from 'framer-motion';

interface AnimatedSunLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const AnimatedSunLogo: React.FC<AnimatedSunLogoProps> = ({ size = 'md', className = '' }) => {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
    xl: 'w-20 h-20'
  };

  const centerRadius = {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20
  };

  // Create 32 rays for denser, more beautiful appearance
  const rayCount = 32;
  const rays = Array.from({ length: rayCount }, (_, i) => {
    const angle = (i * (360 / rayCount)) * (Math.PI / 180);
    const innerRadius = 28;
    const outerRadius = i % 2 === 0 ? 48 : 44; // Alternating ray lengths for more dynamic look
    const x1 = 50 + Math.cos(angle) * innerRadius;
    const y1 = 50 + Math.sin(angle) * innerRadius;
    const x2 = 50 + Math.cos(angle) * outerRadius;
    const y2 = 50 + Math.sin(angle) * outerRadius;
    
    return { x1, y1, x2, y2, angle: i * (360 / rayCount), isLong: i % 2 === 0 };
  });

  return (
    <div className={`relative ${sizeClasses[size]} ${className}`}>
      {/* Outer Glow Ring - Multiple layers for depth */}
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(251, 191, 36, 0.4) 0%, rgba(245, 158, 11, 0.3) 30%, rgba(217, 119, 6, 0.2) 60%, transparent 80%)',
        }}
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.6, 0.3],
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />

      {/* Secondary Glow */}
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(251, 191, 36, 0.3) 0%, rgba(245, 158, 11, 0.2) 40%, transparent 70%)',
        }}
        animate={{
          scale: [1.1, 1.3, 1.1],
          opacity: [0.2, 0.5, 0.2],
        }}
        transition={{
          duration: 6,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 1
        }}
      />

      {/* Animated Rays with Beautiful Gradient */}
      <motion.div
        className="absolute inset-0"
        animate={{ rotate: 360 }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: "linear"
        }}
      >
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full"
        >
          {rays.map((ray, i) => (
            <motion.line
              key={i}
              x1={ray.x1}
              y1={ray.y1}
              x2={ray.x2}
              y2={ray.y2}
              stroke="url(#enhancedRayGradient)"
              strokeWidth={ray.isLong ? "3" : "2"}
              strokeLinecap="round"
              initial={{ opacity: 0.6 }}
              animate={{ 
                opacity: [0.6, 1, 0.8, 1, 0.6],
                strokeWidth: ray.isLong ? [3, 3.5, 3] : [2, 2.5, 2]
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            />
          ))}
          
          {/* Enhanced Gradient definitions */}
          <defs>
            <linearGradient id="enhancedRayGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef3c7" stopOpacity="1" />
              <stop offset="30%" stopColor="#fbbf24" stopOpacity="0.95" />
              <stop offset="70%" stopColor="#f59e0b" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#d97706" stopOpacity="0.8" />
            </linearGradient>
            <radialGradient id="centerGradient" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef9e7" />
              <stop offset="20%" stopColor="#fef3c7" />
              <stop offset="50%" stopColor="#fbbf24" />
              <stop offset="80%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#d97706" />
            </radialGradient>
            <radialGradient id="innerGlow" cx="50%" cy="50%" r="40%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#fef3c7" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.4" />
            </radialGradient>
          </defs>
        </svg>
      </motion.div>

      {/* Central Sun with Enhanced Design */}
      <motion.div
        className="absolute inset-0 flex items-center justify-center"
        animate={{
          scale: [1, 1.08, 1],
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      >
        {/* Outer Ring */}
        <motion.div
          className="absolute rounded-full border-2 border-yellow-300/50"
          style={{
            width: `${centerRadius[size] * 2.4}px`,
            height: `${centerRadius[size] * 2.4}px`,
          }}
          animate={{
            rotate: [0, 360],
            scale: [1, 1.1, 1],
          }}
          transition={{
            rotate: { duration: 15, repeat: Infinity, ease: "linear" },
            scale: { duration: 3, repeat: Infinity, ease: "easeInOut" }
          }}
        />

        {/* Main Sun Body */}
        <motion.div
          className="rounded-full relative overflow-hidden"
          style={{
            width: `${centerRadius[size] * 2}px`,
            height: `${centerRadius[size] * 2}px`,
            background: 'radial-gradient(circle at 30% 30%, #fef9e7 0%, #fef3c7 25%, #fbbf24 50%, #f59e0b 75%, #d97706 100%)',
            boxShadow: `
              0 0 ${centerRadius[size]}px rgba(251, 191, 36, 0.6),
              0 0 ${centerRadius[size] * 1.5}px rgba(245, 158, 11, 0.4),
              0 0 ${centerRadius[size] * 2}px rgba(217, 119, 6, 0.3),
              inset 0 0 ${centerRadius[size] * 0.5}px rgba(255, 255, 255, 0.3)
            `
          }}
          animate={{
            boxShadow: [
              `0 0 ${centerRadius[size]}px rgba(251, 191, 36, 0.6), 0 0 ${centerRadius[size] * 1.5}px rgba(245, 158, 11, 0.4), 0 0 ${centerRadius[size] * 2}px rgba(217, 119, 6, 0.3), inset 0 0 ${centerRadius[size] * 0.5}px rgba(255, 255, 255, 0.3)`,
              `0 0 ${centerRadius[size] * 1.2}px rgba(251, 191, 36, 0.8), 0 0 ${centerRadius[size] * 2}px rgba(245, 158, 11, 0.6), 0 0 ${centerRadius[size] * 2.5}px rgba(217, 119, 6, 0.4), inset 0 0 ${centerRadius[size] * 0.5}px rgba(255, 255, 255, 0.4)`,
              `0 0 ${centerRadius[size]}px rgba(251, 191, 36, 0.6), 0 0 ${centerRadius[size] * 1.5}px rgba(245, 158, 11, 0.4), 0 0 ${centerRadius[size] * 2}px rgba(217, 119, 6, 0.3), inset 0 0 ${centerRadius[size] * 0.5}px rgba(255, 255, 255, 0.3)`
            ]
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        >
          {/* Inner Highlight */}
          <motion.div
            className="absolute top-1 left-1 rounded-full bg-white/40"
            style={{
              width: `${centerRadius[size] * 0.6}px`,
              height: `${centerRadius[size] * 0.6}px`,
            }}
            animate={{
              opacity: [0.4, 0.7, 0.4],
              scale: [1, 1.1, 1],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
        </motion.div>
      </motion.div>

      {/* Floating Sparkles */}
      <motion.div
        className="absolute inset-0 rounded-full flex items-center justify-center"
        animate={{
          rotate: [0, 360],
        }}
        transition={{
          duration: 25,
          repeat: Infinity,
          ease: "linear"
        }}
      >
        {Array.from({ length: 8 }).map((_, i) => {
          const sparkleAngle = i * 45;
          const sparkleRadius = centerRadius[size] * 1.8;
          return (
            <motion.div
              key={i}
              className="absolute"
              style={{
                left: `${50 + Math.cos((sparkleAngle) * Math.PI / 180) * sparkleRadius}%`,
                top: `${50 + Math.sin((sparkleAngle) * Math.PI / 180) * sparkleRadius}%`,
              }}
            >
              <motion.div
                className="w-1 h-1 bg-white rounded-full"
                animate={{
                  opacity: [0, 1, 0],
                  scale: [0.5, 1.5, 0.5],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  delay: i * 0.25,
                }}
              />
            </motion.div>
          );
        })}
      </motion.div>

      {/* Counter-rotating inner sparkles */}
      <motion.div
        className="absolute inset-0 rounded-full flex items-center justify-center"
        animate={{
          rotate: [360, 0],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: "linear"
        }}
      >
        {Array.from({ length: 6 }).map((_, i) => {
          const sparkleAngle = i * 60;
          const sparkleRadius = centerRadius[size] * 1.2;
          return (
            <motion.div
              key={i}
              className="absolute"
              style={{
                left: `${50 + Math.cos((sparkleAngle) * Math.PI / 180) * sparkleRadius}%`,
                top: `${50 + Math.sin((sparkleAngle) * Math.PI / 180) * sparkleRadius}%`,
              }}
            >
              <motion.div
                className="w-0.5 h-0.5 bg-yellow-200 rounded-full"
                animate={{
                  opacity: [0, 1, 0],
                  scale: [0.3, 1.2, 0.3],
                }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  delay: i * 0.2,
                }}
              />
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
};

export default AnimatedSunLogo;