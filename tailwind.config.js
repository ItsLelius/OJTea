/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx}",
  ],

  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        surface: "var(--surface)",
        label: "var(--label)",
        "label-2": "var(--label-2)",
        separator: "var(--separator)",

        accent: {
          DEFAULT: "var(--accent)",
          hover: "var(--accent-hover)",
          tint: "var(--accent-tint)",
        },

        success: {
          DEFAULT: "var(--success)",
          tint: "var(--success-tint)",
        },

        warning: {
          DEFAULT: "var(--warning)",
          tint: "var(--warning-tint)",
        },

        danger: {
          DEFAULT: "var(--danger)",
          tint: "var(--danger-tint)",
        },

        material: "var(--material)",
        leaf: "var(--leaf)",
        steep: "var(--steep)",
        info: { DEFAULT: "var(--info)", tint: "var(--info-tint)" },
      },

      borderRadius: {
        sm: "var(--r-sm)",
        md: "var(--r-md)",
        lg: "var(--r-lg)",
        xl: "var(--r-xl)",
      },

      boxShadow: {
        1: "var(--shadow-1)",
        2: "var(--shadow-2)",
        3: "var(--shadow-3)",
      },

      fontFamily: {
        sans: ["var(--font-system)"],
      },

      maxWidth: {
        page: "70rem",
      },

      transitionTimingFunction: {
        apple: "var(--ease)",
      },

      transitionDuration: {
        press: "var(--dur-press)",
        ui: "var(--dur-ui)",
        sheet: "var(--dur-sheet)",
      },
    },
  },

  plugins: [],
};