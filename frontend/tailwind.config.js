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
          navy: '#172554',
          slate: '#1E293B',
          blue: '#2563EB',
          bg: '#F8FAFC',
          card: '#FFFFFF',
          secondary: '#F1F5F9',
          border: '#E2E8F0',
          text: '#0F172A',
          subtext: '#64748B',
          muted: '#94A3B8',
          success: '#16A34A',
          warning: '#D97706',
          danger: '#DC2626',
        },
      },
    },
  },
  plugins: [],
};
