const color = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: color('bg'),
        card: color('card'),
        ink: color('ink'),
        muted: color('muted'),
        line: color('line'),
        primary: color('primary'),
        onPrimary: color('on-primary'),
        danger: color('danger'),
        warn: color('warn'),
      },
    },
  },
};
