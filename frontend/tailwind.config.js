/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'DM Sans', 'system-ui', 'sans-serif'],
      },
      colors: {
        indigo: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
          800: '#3730A3', // Primary Deep Indigo
          900: '#2E287D', // Rich University Masthead Indigo
          950: '#1E1B4B',
        },
        violet: {
          50: '#F5F3FF',
          100: '#EDE9FE',
          200: '#DDD6FE',
          300: '#C4B5FD',
          400: '#A78BFA',
          500: '#8B5CF6',
          600: '#7C3AED', // Secondary Soft Violet
          700: '#6D28D9',
          800: '#5B21B6',
          900: '#4C1D95',
        },
        sky: {
          50: '#F0F9FF',
          100: '#E0F2FE',
          200: '#BAE6FD',
          300: '#7DD3FC',
          400: '#38BDF8',
          500: '#0EA5E9', // Accent Sky Blue
          600: '#0284C7',
          700: '#0369A1',
          800: '#075985',
          900: '#0C4A6E',
        },
        brand: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#6366F1',
          600: '#4338CA',
          700: '#3730A3',
          800: '#2E287D',
          900: '#1E1B4B',
        },
        accent: {
          50: '#F0F9FF',
          100: '#E0F2FE',
          500: '#0EA5E9',
          600: '#0284C7',
        },
        charcoal: '#1E293B',
        surface: {
          canvas: '#F8F7FC', // Soft Lavender White
          subtle: '#F4F3FA',
          card: '#FFFFFF',
          border: '#E5E7EB', // Light Grey
          muted: '#ECEAF6',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(30, 41, 59, 0.04), 0 1px 4px rgba(55, 48, 163, 0.03)',
        'card-hover': '0 10px 26px -8px rgba(55, 48, 163, 0.14), 0 3px 8px -3px rgba(30, 41, 59, 0.05)',
        soft: '0 2px 10px rgba(55, 48, 163, 0.16)',
        elevated: '0 18px 40px -12px rgba(30, 27, 75, 0.22)',
      },
      borderRadius: {
        xl: '0.75rem',
        '2xl': '1rem',
        '3xl': '1.375rem',
      },
    },
  },
  plugins: [],
};
