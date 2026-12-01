/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f7f2',
          100: '#d4e8d9',
          200: '#a8d1b3',
          300: '#6fb384',
          400: '#4a9960',
          DEFAULT: '#2d6a4f',
          600: '#245840',
          700: '#1b4530',
          800: '#133321',
          900: '#0a2113',
        },
        accent: {
          50: '#fef7ed',
          100: '#fdecd3',
          200: '#fad5a5',
          300: '#f6b96d',
          400: '#f19a3e',
          DEFAULT: '#c77b2a',
          600: '#a66322',
          700: '#854c1b',
          800: '#6b3c17',
          900: '#562f13',
        },
        charcoal: {
          50: '#f5f5f5',
          100: '#e5e5e5',
          200: '#cccccc',
          300: '#b3b3b3',
          400: '#808080',
          500: '#4d4d4d',
          DEFAULT: '#2d2d2d',
          700: '#1f1f1f',
          800: '#141414',
          900: '#0a0a0a',
        },
        surface: {
          DEFAULT: '#faf8f5',
          raised: '#ffffff',
          sunken: '#f2efe9',
        },
        success: '#1a7a3a',
        warning: '#c47f17',
        error: '#c53030',
      },
      fontFamily: {
        sans: [
          'Inter',
          'Noto Sans Telugu',
          'Noto Sans Tamil',
          'Noto Sans Devanagari',
          'system-ui',
          'sans-serif',
        ],
      },
      lineHeight: {
        indic: '1.8',
      },
      borderRadius: {
        sm: '4px',
        DEFAULT: '6px',
        lg: '8px',
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(0, 0, 0, 0.08), 0 1px 2px -1px rgba(0, 0, 0, 0.06)',
        'card-hover': '0 4px 6px -1px rgba(0, 0, 0, 0.08), 0 2px 4px -2px rgba(0, 0, 0, 0.04)',
        modal: '0 10px 25px -3px rgba(0, 0, 0, 0.1), 0 4px 10px -4px rgba(0, 0, 0, 0.06)',
      },
      animation: {
        'fade-in': 'fadeIn 200ms ease-out',
        'slide-up': 'slideUp 200ms ease-out',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
      },
    },
  },
  plugins: [],
};
