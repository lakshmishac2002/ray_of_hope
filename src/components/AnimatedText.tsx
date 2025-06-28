import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface AnimatedTextProps {
  text: string;
  className?: string;
  delay?: number;
  duration?: number;
  staggerDelay?: number;
  animationType?: 'fadeUp' | 'fadeIn' | 'slideIn' | 'reveal';
}

const AnimatedText: React.FC<AnimatedTextProps> = ({
  text,
  className = '',
  delay = 0,
  duration = 0.6,
  staggerDelay = 0.05,
  animationType = 'fadeUp'
}) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, delay * 1000);

    return () => clearTimeout(timer);
  }, [delay]);

  const words = text.split(' ');

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: staggerDelay,
        delayChildren: delay,
      },
    },
  };

  const getWordVariants = () => {
    switch (animationType) {
      case 'fadeUp':
        return {
          hidden: { 
            opacity: 0, 
            y: 20,
            rotateX: 90
          },
          visible: { 
            opacity: 1, 
            y: 0,
            rotateX: 0,
            transition: { 
              duration,
              ease: "easeOut"
            }
          },
        };
      case 'fadeIn':
        return {
          hidden: { opacity: 0 },
          visible: { 
            opacity: 1,
            transition: { duration }
          },
        };
      case 'slideIn':
        return {
          hidden: { 
            opacity: 0, 
            x: -20 
          },
          visible: { 
            opacity: 1, 
            x: 0,
            transition: { 
              duration,
              ease: "easeOut"
            }
          },
        };
      case 'reveal':
        return {
          hidden: { 
            opacity: 0, 
            scale: 0.8,
            rotateY: 90
          },
          visible: { 
            opacity: 1, 
            scale: 1,
            rotateY: 0,
            transition: { 
              duration,
              ease: "backOut"
            }
          },
        };
      default:
        return {
          hidden: { opacity: 0, y: 20 },
          visible: { 
            opacity: 1, 
            y: 0,
            transition: { duration }
          },
        };
    }
  };

  const wordVariants = getWordVariants();

  return (
    <motion.div
      className={className}
      variants={containerVariants}
      initial="hidden"
      animate={isVisible ? "visible" : "hidden"}
      style={{ perspective: '1000px' }}
    >
      {words.map((word, index) => (
        <motion.span
          key={index}
          variants={wordVariants}
          className="inline-block mr-2"
          style={{ 
            transformOrigin: 'center bottom',
            transformStyle: 'preserve-3d',
            // Ensure text is always visible with fallback color
            color: 'inherit'
          }}
        >
          {word}
        </motion.span>
      ))}
    </motion.div>
  );
};

export default AnimatedText;