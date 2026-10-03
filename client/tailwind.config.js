/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Outfit', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        brand: {
          dark: '#0b0f19',
          darker: '#050811',
          panel: 'rgba(17, 24, 39, 0.75)',
          accent: '#3b82f6',
          indigo: '#6366f1',
          cyan: '#06b6d4',
          emerald: '#10b981',
          bronze: '#cd7f32',
          silver: '#94a3b8',
          gold: '#f59e0b',
          diamond: '#38bdf8'
        }
      }
    },
  },
  plugins: [],
}
