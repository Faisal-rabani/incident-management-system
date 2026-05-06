/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ['./src/**/*.{js,jsx,ts,tsx}'],
    theme: {
        extend: {
            colors: {
                severity: {
                    P0: '#ef4444',
                    P1: '#f97316',
                    P2: '#eab308',
                    P3: '#22c55e',
                },
            },
        },
    },
    plugins: [],
};
