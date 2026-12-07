import type { Config } from 'tailwindcss';

// Color tokens are named for what they mean in this product, not for
// generic brand hues: "ink" is the institutional anchor, "paper" is the
// cool background, and "verdict.*" are functional - they only ever appear
// on an actual SCAM / SUSPICIOUS / LIKELY_SAFE result, never as decoration.
const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#101A33',
          soft: '#1E2C4D',
        },
        paper: {
          DEFAULT: '#EDF0F1',
          dim: '#DEE3E4',
        },
        verdict: {
          scam: '#C23B2A',
          'scam-soft': '#F3DBD3',
          // the *-ink shades are for text: the base hues fail contrast on the
          // soft backgrounds
          'scam-ink': '#9E2A1C',
          suspicious: '#D89A22',
          'suspicious-soft': '#F6E8C9',
          'suspicious-ink': '#6E4A00',
          safe: '#2C7A4B',
          'safe-soft': '#D9EADD',
          'safe-ink': '#1E5A36',
        },
        signal: '#2C5F7C',
      },
      fontFamily: {
        display: ['var(--font-archivo)', 'system-ui', 'sans-serif'],
        body: ['var(--font-noto)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        stamp: '999px',
      },
    },
  },
  plugins: [],
};

export default config;
