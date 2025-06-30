/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Light theme colors (existing)
        background: {
          50: '#fefefe',
          100: '#fdfdfd',
          200: '#fafafa',
          300: '#f7f7f7',
          400: '#f0f0f0',
          500: '#e8e8e8',
        },
        primary: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
        },
        secondary: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
        },
        accent: {
          50: '#fdf4ff',
          100: '#fae8ff',
          200: '#f5d0fe',
          300: '#f0abfc',
          400: '#e879f9',
          500: '#d946ef',
          600: '#c026d3',
          700: '#a21caf',
          800: '#86198f',
          900: '#701a75',
        },
        success: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        warning: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
        },
        // High-contrast dark theme colors
        dark: {
          // Background colors (avoid pure black)
          bg: {
            primary: '#121212', // Main background
            secondary: '#1E1E1E', // Secondary background
            tertiary: '#2A2A2A', // Tertiary background
            elevated: '#323232', // Elevated components
            highlight: '#3A3A3A', // Highlighted areas
          },
          // Text colors with high contrast
          text: {
            primary: '#FFFFFF', // Primary text (white)
            secondary: '#CCCCCC', // Secondary text (light gray)
            muted: '#A0A0A0', // Muted text (still readable)
            disabled: '#6E6E6E', // Disabled text
          },
          // Interactive elements
          interactive: {
            primary: '#FF9D4D', // Primary interactive (orange)
            primaryHover: '#FFB77D', // Primary hover state
            secondary: '#4DA3FF', // Secondary interactive (blue)
            secondaryHover: '#7DBCFF', // Secondary hover state
            focus: '#FFFFFF', // Focus ring color
          },
          // Status colors
          status: {
            success: '#4ADE80', // Success (green)
            warning: '#FBBF24', // Warning (yellow)
            error: '#F87171', // Error (red)
            info: '#60A5FA', // Info (blue)
          },
          // Borders
          border: {
            subtle: '#3A3A3A', // Subtle borders
            strong: '#5A5A5A', // Strong borders
            focus: '#FF9D4D', // Focus borders
          },
        }
      },
      fontFamily: {
        'inter': ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'sun-glow': 'sunGlow 3s ease-in-out infinite',
        'sun-rays': 'sunRays 2.5s linear infinite',
        'fade-up': 'fadeUp 0.8s ease-out forwards',
        'fade-up-delay': 'fadeUp 0.8s ease-out 0.2s forwards',
        'text-reveal': 'textReveal 0.6s ease-out forwards',
        'float': 'float 6s ease-in-out infinite',
        'pulse-gentle': 'pulseGentle 2s ease-in-out infinite',
      },
      keyframes: {
        sunGlow: {
          '0%, 100%': { 
            boxShadow: '0 0 20px rgba(249, 115, 22, 0.3), 0 0 40px rgba(249, 115, 22, 0.2), 0 0 60px rgba(249, 115, 22, 0.1)',
            transform: 'scale(1)'
          },
          '50%': { 
            boxShadow: '0 0 30px rgba(249, 115, 22, 0.5), 0 0 60px rgba(249, 115, 22, 0.3), 0 0 90px rgba(249, 115, 22, 0.2)',
            transform: 'scale(1.05)'
          },
        },
        sunRays: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        fadeUp: {
          '0%': { 
            opacity: '0', 
            transform: 'translateY(30px)' 
          },
          '100%': { 
            opacity: '1', 
            transform: 'translateY(0)' 
          },
        },
        textReveal: {
          '0%': { 
            opacity: '0', 
            transform: 'translateY(20px) rotateX(90deg)' 
          },
          '100%': { 
            opacity: '1', 
            transform: 'translateY(0) rotateX(0deg)' 
          },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        pulseGentle: {
          '0%, 100%': { opacity: '0.8' },
          '50%': { opacity: '1' },
        }
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
};