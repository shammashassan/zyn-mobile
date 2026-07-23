/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        foreground: {
          DEFAULT: '#0f172a',
          dark: '#f8fafc',
        },
        muted: {
          DEFAULT: '#f1f5f9',
          dark: '#1e293b',
          foreground: '#64748b',
          'foreground-dark': '#94a3b8',
        },
        card: {
          DEFAULT: '#ffffff',
          dark: '#1e293b',
          foreground: '#0f172a',
          'foreground-dark': '#f8fafc',
        },
        input: {
          DEFAULT: '#ffffff',
          dark: '#1e293b',
        },
        primary: {
          DEFAULT: '#2563eb',
          light: '#eff6ff',
          dark: '#1d4ed8',
          foreground: '#ffffff',
        },
        success: '#16a34a',
        warning: '#d97706',
        danger: '#dc2626',
        neutral: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          500: '#64748b',
          700: '#334155',
          900: '#0f172a',
        },
        surface: {
          DEFAULT: '#ffffff',
          dark: '#131927',
        },
        background: {
          DEFAULT: '#f8fafc',
          dark: '#0b0f19',
        },
        border: {
          DEFAULT: '#e2e8f0',
          dark: '#1e293b',
        },
      },
      borderRadius: {
        card: '20px',
        btn: '14px',
        input: '12px',
      },
    },
  },
  plugins: [],
};
