import type { Config } from "tailwindcss";

// Brand palette — Build Specification §9.1 (hex is authoritative for digital).
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#004976",
        "dark-navy": "#041E42",
        olive: "#8F993E",
        orange: "#EF9600",
        gold: "#F0B323",
        teal: "#4797A8",
        aqua: "#40C1AC",
        plum: "#893B67",
        "cool-grey": "#97999B",
        terracotta: "#BD472A",
        // "Ink" shades: the same brand hues darkened until small text passes WCAG AA (4.5:1) on
        // white and on the colour's own 15% tint. Use these for coloured TEXT (badges, eyebrows,
        // labels); keep the brand hue itself for borders, dots, rules and fills.
        "orange-ink": "#935C00",
        "teal-ink": "#346F7B",
        "olive-ink": "#666D2C",
        "terracotta-ink": "#AA4026",
        "aqua-ink": "#267568",
        "gold-ink": "#8A6409",
        // Warm neutrals: a chosen, slightly warm paper/ink rather than stark white / cold grey.
        // paper matches the tinted panels on amalaeducation.org so the two sites read as one family.
        // ink-soft is the secondary-text colour (5.99:1 on white); cool grey is 2.86:1 and is kept
        // for rules, borders and backgrounds, as the brand guidelines assign it.
        paper: "#F6F6F3",
        "paper-card": "#FFFFFF",
        ink: "#20293B",
        "ink-soft": "#5A6473",
        line: "#E7E3DA",
      },
      fontFamily: {
        // Roboto (headings) / Lato (body), self-hosted via next/font in app/layout.tsx;
        // fallback stacks per spec §9.2.
        heading: ["var(--font-roboto)", "Roboto", "Arial", "sans-serif"],
        body: ["var(--font-lato)", "Lato", "Helvetica Neue", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
