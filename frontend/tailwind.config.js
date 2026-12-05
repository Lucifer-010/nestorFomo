/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        fomo: {
          bg: '#06040F',
          card: '#0E0C1A',
          surface: '#161426',
          elevated: '#1D1B30',
          border: 'rgba(255, 255, 255, 0.07)',
          blue: '#4F6BFF',
          blueHover: '#5E78FF',
          green: '#00D26A',
          red: '#FF4D2E',
          muted: '#8A899E',
        },
        brand: {
          400: '#6D85FF',
          500: '#4F6BFF',
          600: '#3D56E8',
        },
        dark: {
          950: '#04030A',
          900: '#06040F',
          850: '#0E0C1A',
          800: '#161426',
          750: '#1D1B30',
          700: '#2A2740',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        'fomo-blue': '0 8px 30px -4px rgba(79, 107, 255, 0.45)',
        'fomo-dock': '0 16px 40px -8px rgba(0, 0, 0, 0.75), inset 0 1px 0 0 rgba(255, 255, 255, 0.14)',
        'fomo-card': '0 10px 30px -10px rgba(0, 0, 0, 0.55)',
      },
    },
  },
  plugins: [],
};
