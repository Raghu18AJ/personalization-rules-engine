/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#0B0E14',
          panel: '#12161F',
          raised: '#171C28',
          border: '#232838',
        },
        text: {
          primary: '#E8EAED',
          muted: '#8B92A6',
          faint: '#565D70',
        },
        state: {
          browser: '#6C8EF5',
          comparer: '#F5B942',
          discount: '#F56C6C',
          abandoner: '#9B6CF5',
          loyal: '#4CD9A0',
        },
      },
      fontFamily: {
        display: ['var(--font-space-grotesk)', 'sans-serif'],
        body: ['var(--font-inter)', 'sans-serif'],
        mono: ['var(--font-jetbrains)', 'monospace'],
      },
    },
  },
  plugins: [],
};
