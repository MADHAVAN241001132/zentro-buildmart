import type { Config } from 'tailwindcss';

// Brand palette with CSS-variable RGB triplets so multi-tenant themes scope cleanly while
// defaulting to Royal Heritage (Burgundy #6A0D2A, Cream #FFF4E6, Champagne Gold #C9A45C).
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        burgundy: {
          DEFAULT: 'rgb(var(--zb-primary-rgb, 106 13 42) / <alpha-value>)',
          deep: 'rgb(var(--zb-primary-deep-rgb, 69 8 28) / <alpha-value>)',
        },
        cream: 'rgb(var(--zb-bg-rgb, 255 244 230) / <alpha-value>)',
        gold: 'rgb(var(--zb-accent-rgb, 201 164 92) / <alpha-value>)',
        card: 'rgb(var(--zb-card-rgb, 255 250 244) / <alpha-value>)',
        line: 'rgb(var(--zb-border-rgb, 230 213 195) / <alpha-value>)',
        ink: {
          DEFAULT: 'rgb(var(--zb-text-rgb, 59 37 41) / <alpha-value>)',
          muted: 'rgb(var(--zb-text-muted-rgb, 128 108 101) / <alpha-value>)',
        },
        'on-primary': 'rgb(var(--zb-on-primary-rgb, 255 244 230) / <alpha-value>)',
        'on-accent': 'rgb(var(--zb-on-accent-rgb, 69 8 28) / <alpha-value>)',
        sidebar: {
          start: 'rgb(var(--zb-sidebar-start-rgb, 69 8 28) / <alpha-value>)',
          end: 'rgb(var(--zb-sidebar-end-rgb, 106 13 42) / <alpha-value>)',
          text: 'rgb(var(--zb-sidebar-text-rgb, 255 244 230) / <alpha-value>)',
          accent: 'rgb(var(--zb-sidebar-accent-rgb, 201 164 92) / <alpha-value>)',
        },
        success: '#287D50',
        warning: '#B7791F',
        danger: '#B42318',
        stitch: {
          surface: '#fff8f7',
          container: '#ffe9eb',
          outline: '#dcc0c3',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        sans: ['var(--font-ui)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        control: '0.5rem',
        card: '0.75rem',
      },
      boxShadow: {
        rest: '0 4px 12px 0 rgba(59, 37, 41, 0.06)',
        hover: '0 8px 24px 0 rgba(59, 37, 41, 0.10)',
      },
      maxWidth: {
        content: '1440px',
      },
    },
  },
  plugins: [],
};

export default config;
