const { join } = require('path');
const shared = require('@cinefolify/config/tailwind/preset');

/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [require('nativewind/preset'), shared],
  // No app o tema segue o sistema (claro/escuro)
  darkMode: 'media',
  content: [
    join(__dirname, 'app/**/*.{ts,tsx}'),
    join(__dirname, 'src/**/*.{ts,tsx}'),
    join(__dirname, '../../packages/ui/src/native/**/*.{ts,tsx}'),
  ],
};
