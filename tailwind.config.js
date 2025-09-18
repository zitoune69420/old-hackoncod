/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: "class",
    content: [
      "./app/**/*.{js,ts,jsx,tsx,mdx}",
      "./components/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
      extend: {
        colors: {
          neutral: {
            50: '#fafafa',
            100: '#f5f5f5',
            150: '#f0f0f0',
            200: '#e5e5e5',
            250: '#e0e0e0',
            300: '#d4d4d4',
            350: '#d0d0d0',
            400: '#a3a3a3',
            450: '#9a9a9a',
            500: '#737373',
            550: '#6a6a6a',
            600: '#525252',
            650: '#4a4a4a',
            700: '#404040',
            750: '#3a3a3a',
            800: '#262626',
            850: '#1f1f1f',
            900: '#171717',
            950: '#0a0a0a',
          }
        }
      },
    },
    plugins: [],
  };
  