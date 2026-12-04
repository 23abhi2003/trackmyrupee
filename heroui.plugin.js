const { heroui } = require("@heroui/theme/plugin");

module.exports = heroui({
  themes: {
    light: {
      colors: {
        background: "#FAF7EF", // warm ivory cream behind Track My Rupee logo
        foreground: "#061B68", // deep royal navy from logo arrow & text
        primary: {
          50: "#FFF6E8",
          100: "#FDE7C4",
          200: "#FBD498",
          300: "#F7BC62",
          400: "#F2A538",
          500: "#EB9323", // vibrant saffron orange from logo ₹ & TRACK
          600: "#C96F12",
          700: "#9E530B",
          800: "#753B07",
          900: "#4D2504",
          DEFAULT: "#EB9323",
          foreground: "#061B68",
        },
        secondary: {
          50: "#E8EEFA",
          100: "#C6D3F2",
          200: "#9EB6E9",
          300: "#6F92DE",
          400: "#3A64C9",
          500: "#0A2484", // royal navy blue from logo arrow
          600: "#061B68",
          700: "#04134B",
          800: "#030D36",
          900: "#020822",
          DEFAULT: "#0A2484",
          foreground: "#FAF7EF",
        },
        success: {
          DEFAULT: "#16803C", // growth emerald
          foreground: "#FAF7EF",
        },
        danger: {
          DEFAULT: "#C82333", // crimson alert
          foreground: "#FAF7EF",
        },
        warning: {
          DEFAULT: "#C96F12", // burnt saffron
          foreground: "#FAF7EF",
        },
        content1: {
          DEFAULT: "#FFFFFF",
          foreground: "#061B68",
        },
        content2: {
          DEFAULT: "#F3EDE0",
          foreground: "#061B68",
        },
        divider: "rgba(6, 27, 104, 0.12)",
      },
    },
  },
});
