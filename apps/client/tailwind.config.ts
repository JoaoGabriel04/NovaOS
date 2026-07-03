import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}', '../../packages/ui/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        accent: 'var(--nova-accent)',
      },
      borderRadius: {
        window: 'var(--nova-radius-window)',
        control: 'var(--nova-radius-control)',
      },
    },
  },
  plugins: [],
} satisfies Config;
