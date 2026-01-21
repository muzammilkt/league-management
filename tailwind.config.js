/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#E11D48', // Sporty Red
                    foreground: '#FFFFFF',
                },
                background: '#0f172a', // Slate 900
            },
        },
    },
    plugins: [],
}
