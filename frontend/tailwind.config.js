/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        // Marca oficial: Barlow Condensed para titulos/KPIs, Barlow para el cuerpo.
        sans: ['Barlow', 'system-ui', 'sans-serif'],
        display: ['"Barlow Condensed"', '"Arial Narrow"', 'sans-serif'],
      },
      colors: {
        brand: 'var(--brand-primary)',
        'brand-cyan': 'var(--brand-cyan)',
        'brand-navy': 'var(--brand-navy)',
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
