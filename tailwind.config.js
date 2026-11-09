/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // PRD 9.1
      colors: {
        teal: '#0F766E',
        'teal-light': '#CCFBF1',
        ink: '#111827',
        muted: '#4B5563',
        card: '#F3F4F6',
        line: '#E5E7EB',
        disabled: '#D1D5DB',
        danger: '#B91C1C',
        success: '#15803D',
        warning: '#B45309',
      },
      fontFamily: {
        sans: ['Inter_400Regular'],
        medium: ['Inter_500Medium'],
        semibold: ['Inter_600SemiBold'],
        bold: ['Inter_700Bold'],
      },
      fontSize: {
        small: ['12px', '16px'],
        body: ['16px', '24px'],
        heading: ['18px', '26px'],
        title: ['22px', '28px'],
      },
    },
  },
  plugins: [],
};
