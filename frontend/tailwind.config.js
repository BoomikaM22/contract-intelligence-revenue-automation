/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        enterprise: {
          navy: '#176B5E',
          slate: '#1E293B',
          blue: '#176B5E',
          mint: '#D5EEEA',
          bg: '#F4F7F7',
          card: '#FFFFFF',
          secondary: '#EFF6F5',
          border: '#E2ECEB',
          text: '#111827',
          subtext: '#6B7280',
          muted: '#9CA3AF',
          success: '#176B5E',
          warning: '#D97706',
          danger: '#E11D48',
        },
      },
    },
  },
  plugins: [],
};
