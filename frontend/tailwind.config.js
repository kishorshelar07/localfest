/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#6C47FF', 50: '#F0ECFF', 100: '#E1D8FF', 500: '#6C47FF', 600: '#5A35EE', 700: '#4824DC' },
        secondary: { DEFAULT: '#FF6B35', 50: '#FFF2EC', 100: '#FFE3D4', 500: '#FF6B35', 600: '#EE5A24' },
        surface: { DEFAULT: '#F8F7FF', card: '#FFFFFF' },
        text: { primary: '#1A1A2E', muted: '#6B6B8A', hint: '#9B9BB5' },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        display: ['Clash Display', 'Plus Jakarta Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      borderRadius: { card: '16px', btn: '10px', pill: '999px' },
      boxShadow: {
        card: '0 2px 16px rgba(108, 71, 255, 0.06)',
        'card-hover': '0 8px 32px rgba(108, 71, 255, 0.12)',
        primary: '0 4px 20px rgba(108, 71, 255, 0.3)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease',
        'slide-up': 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        'pulse-slow': 'pulse 3s infinite',
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp: { from: { opacity: 0, transform: 'translateY(16px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [],
};
