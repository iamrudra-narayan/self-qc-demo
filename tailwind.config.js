/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        canvas: '#F6F7F8',
        line: '#E2E5E9',
        'line-strong': '#CBD1D9',
        ink: '#111317',
        'ink-2': '#3A404A',
        'ink-3': '#667085',
        'ink-4': '#98A2B3',
        rail: '#111317',
        'rail-line': '#1F2329',
        'rail-muted': '#8B94A3',
        'rail-hover': '#1A1D23',
        'rail-active': '#232830',
        accent: '#0F4C81',
        'accent-hover': '#0B3A63',
        'accent-soft': '#E7EFF7',
        'accent-ring': '#9DBBD8',
        pass: '#1E7F4F',
        'pass-soft': '#E8F5EE',
        fail: '#B42318',
        'fail-soft': '#FDECEA',
        flag: '#A15C07',
        'flag-soft': '#FDF4E3',
      },
      boxShadow: {
        panel: '0 1px 2px rgba(16, 24, 40, 0.04)',
        pop: '0 16px 40px -12px rgba(16, 24, 40, 0.28)',
      },
    },
  },
  plugins: [],
};
