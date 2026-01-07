/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // Cores do sistema - Chapa & Receitas
        primary: {
          DEFAULT: '#22c55e', // Verde
          dark: '#16a34a',
          light: '#4ade80',
        },
        danger: '#ef4444', // Vermelho
        warning: '#eab308', // Amarelo
        info: '#3b82f6', // Azul
        muted: '#6b7280', // Cinza
      },
    },
  },
  plugins: [],
};
