import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces/wght.css";
import "@fontsource-variable/fraunces/wght-italic.css";
import "@fontsource-variable/nunito/wght.css";
import "@fontsource/caveat/latin-700.css";
import "@fontsource/special-elite/latin-400.css";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: {
    default: "she's the happiest when she gets flowers",
    template: "%s · Happiest",
  },
  description: "A little flower studio: make a bouquet, give it to her, remember it.",
};

export const viewport: Viewport = {
  themeColor: "#f6e7df",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
