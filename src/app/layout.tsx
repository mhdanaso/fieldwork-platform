import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./studio.css";
import "./refined.css";
import "./hero-folio.css";
import "./typography.css";
import "./live-workspace.css";
import { themeBootstrap } from "@/lib/theme";
import { SiteEffects } from "@/components/site-effects";
import { RoomProvider } from "@/components/room-provider";

const instrumentSans = localFont({
  src: "../../node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2",
  weight: "400 700",
  style: "normal",
  variable: "--font-instrument",
  display: "swap",
  preload: true,
  adjustFontFallback: "Arial",
  fallback: ["Arial", "sans-serif"]
});
const dmSans = localFont({
  src: "../../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-standard-normal.woff2",
  weight: "100 1000",
  style: "normal",
  variable: "--font-dm",
  display: "swap",
  preload: true,
  adjustFontFallback: "Arial",
  fallback: ["Arial", "sans-serif"]
});

export const metadata: Metadata = {
  title: { default: "Fieldwork — Independent, together.", template: "%s | Fieldwork" },
  description: "A considered space for independent people to find good projects, make clear agreements, and do meaningful work together.",
  applicationName: "Fieldwork",
  robots: { index: true, follow: true },
  openGraph: { title: "Fieldwork — Independent, together.", description: "Good work starts with good company. A community for independent people.", type: "website" }
};
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f5f5f7" }, { media: "(prefers-color-scheme: dark)", color: "#101011" }], colorScheme: "light dark" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`${instrumentSans.variable} ${dmSans.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeBootstrap }} /></head><body><a className="skip-link" href="#main">Skip to content</a><RoomProvider>{children}<SiteEffects /></RoomProvider></body></html>;
}
