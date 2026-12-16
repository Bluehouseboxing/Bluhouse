/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    // Escala de radios corta y uniforme: superficies suaves sin llegar a pildora (salvo `full`).
    borderRadius: { none: '0', sm: '4px', DEFAULT: '6px', md: '8px', lg: '10px', xl: '14px', '2xl': '18px', '3xl': '24px', full: '9999px' },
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
