import localFont from "next/font/local";

// Self-hosted variable fonts (no runtime request to Google, better privacy and performance).
export const spaceGrotesk = localFont({
  src: "../public/fonts/space-grotesk-latin-wght-normal.woff2",
  variable: "--font-heading",
  weight: "300 700",
  display: "swap",
});

export const inter = localFont({
  src: "../public/fonts/inter-latin-wght-normal.woff2",
  variable: "--font-body",
  weight: "100 900",
  display: "swap",
});
