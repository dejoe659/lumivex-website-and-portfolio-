import type { Metadata, Viewport } from "next";
import { inter, spaceGrotesk } from "@/lib/fonts";
import { DEFAULT_SETTINGS } from "@/lib/site-defaults";
import { siteUrl } from "@/lib/utils";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#071426",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: DEFAULT_SETTINGS.seo.siteTitle,
    template: DEFAULT_SETTINGS.seo.titleTemplate,
  },
  description: DEFAULT_SETTINGS.seo.description,
  applicationName: "Lumivex Digital Solutions",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Lumivex Digital Solutions Ltd",
    locale: "en_NG",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
