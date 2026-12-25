/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        palm: {
          50: '#F1F8F3',
          100: '#DCEEE1',
          200: '#B8DDC3',
          300: '#89C49B',
          400: '#58A371',
          500: '#358451',
          600: '#26693E',
          700: '#1F5433',
          800: '#1A432A',
          900: '#163723',
          950: '#0D2115',
        },
        coir: {
          50: '#FBF7F2',
          100: '#F4ECE0',
          200: '#E7D5BC',
          300: '#D6B78E',
          400: '#C1935E',
          500: '#AD753E',
          600: '#915C2F',
          700: '#744727',
          800: '#5D3922',
          900: '#4A2E1D',
          950: '#2C1A0F',
        },
        cream: {
          50: '#FDFBF7',
          100: '#F8F3EA',
          200: '#EFE6D8',
          300: '#E3D5C0',
        },
      },
    },
  },
  plugins: [],
};
