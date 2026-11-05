/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        // Una sola familia tipografica (Plus Jakarta Sans) para toda la app;
        // "display" es un alias semantico para titulos/hero, mismo archivo de
        // fuente, sin descargar una segunda familia.
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: 'var(--brand-primary)',
        'bg-dark-sidebar': 'var(--bg-dark-sidebar)',
        'bg-light-workspace': 'var(--bg-light-workspace)',
        'risk-green': 'var(--risk-green)',
        'risk-yellow': 'var(--risk-yellow)',
        'risk-red': 'var(--risk-red)',
      },
    },
  },
  plugins: [],
}
