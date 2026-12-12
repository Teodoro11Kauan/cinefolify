const { join } = require('path');
const preset = require('../../packages/config/tailwind/preset');

/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [preset],
  content: [
    join(__dirname, 'index.html'),
    join(__dirname, 'src/**/*.{ts,tsx}'),
    join(__dirname, '../../packages/ui/src/**/*.{ts,tsx}'),
  ],
};
