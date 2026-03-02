import type { Config } from 'tailwindcss'

export default <Partial<Config>>{
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#3B82F6',
                    blue: '#3B82F6',
                },
                background: '#F8FAFC',
                slate: {
                    900: '#1E293B',
                    600: '#475569',
                }
            },
            borderRadius: {
                'lg': '0.5rem',
                '3xl': '1.5rem',
            },
            fontFamily: {
                sans: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
            },
            fontSize: {
                'base': '1rem',
            }
        }
    }
}
