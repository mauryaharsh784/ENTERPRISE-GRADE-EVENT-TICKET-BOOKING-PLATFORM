/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          bg: '#FFFFFF',
          surface: '#F8FAFC',
          text: '#111827',
          muted: '#64748B',
          primary: '#6D4AFF',
          secondary: '#8B5CF6',
          border: '#E5E7EB',
          success: '#16A34A',
          warning: '#F59E0B',
          error: '#DC2626'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        soft: '0 1px 2px 0 rgba(17, 24, 39, 0.04), 0 4px 12px -2px rgba(17, 24, 39, 0.05)',
        card: '0 1px 3px 0 rgba(17, 24, 39, 0.06), 0 10px 25px -5px rgba(17, 24, 39, 0.06)'
      }
    }
  },
  plugins: []
};
