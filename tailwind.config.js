/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#060508',
          900: '#0B0910',
          850: '#100D16',
          800: '#15111D',
          700: '#1D1828',
          600: '#2A2338',
        },
        gold: {
          50: '#FDF8EB',
          100: '#FAEDCB',
          200: '#F7DF9E',
          300: '#F5C351',
          400: '#E8AE2E',
          500: '#C98F14',
          600: '#9C6D0E',
        },
        emerald: { 500: '#34D399' },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(245,195,81,0.18), 0 18px 60px -24px rgba(245,195,81,0.35)',
        panel: '0 1px 0 rgba(255,255,255,0.04) inset, 0 24px 60px -30px rgba(0,0,0,0.9)',
      },
      keyframes: {
        'chakra-spin': {
          from: { transform: 'rotate(0deg)' },
          to: { transform: 'rotate(360deg)' },
        },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'sheet-in': {
          from: { opacity: '0', transform: 'translateX(24px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        'blur-in': {
          from: { opacity: '0', transform: 'translateY(10px)', filter: 'blur(10px)' },
          to: { opacity: '1', transform: 'translateY(0)', filter: 'blur(0)' },
        },
        'code-shake': {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-5px)' },
          '40%, 80%': { transform: 'translateX(5px)' },
        },
      },
      animation: {
        'chakra-spin': 'chakra-spin 18s linear infinite',
        'fade-up': 'fade-up 360ms cubic-bezier(0.22,1,0.36,1) both',
        'sheet-in': 'sheet-in 240ms cubic-bezier(0.22,1,0.36,1) both',
        'blur-in': 'blur-in 620ms cubic-bezier(0.22,1,0.36,1) both',
        'code-shake': 'code-shake 320ms ease-in-out both',
      },
    },
  },
  plugins: [],
}
