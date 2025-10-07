module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        'kalnia':['Merriweather', 'serif'],
        'kalnia2':['Libre Baskerville', 'serif'],
        'kalnia3':['Permanent Marker', 'cursive'],
        'kalnia4':['Josefin Sans', 'sans-serif'],
        'kalnia5':['Fjalla One', 'sans-serif'],
        'spectral':['Spectral SC', 'serif'],
        'fjalla':['Fjalla One', 'serif'],
        'fjala':['Fjalla One', 'serif'],
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
