import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17231f",
        muted: "#65716b",
        brand: { DEFAULT: "#176b52", dark: "#0e4d3a", soft: "#e2f3ec" },
        cream: "#f7f5ef",
        line: "#dce3df"
      },
      boxShadow: { card: "0 20px 60px rgba(23, 48, 39, 0.09)" },
      borderRadius: { xl2: "1.5rem" }
    }
  },
  plugins: []
} satisfies Config;
