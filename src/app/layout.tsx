import type { Metadata, Viewport } from "next";
import "@fontsource/outfit/400.css";
import "@fontsource/outfit/500.css";
import "@fontsource/outfit/600.css";
import "@fontsource/outfit/700.css";
import "@fontsource/work-sans/400.css";
import "@fontsource/work-sans/500.css";
import "@fontsource/work-sans/600.css";
import "./globals.css";
import "./studio.css";
import "./refined.css";
import "./hero-folio.css";
import { themeBootstrap } from "@/lib/theme";
import { SiteEffects } from "@/components/site-effects";
import { RoomProvider } from "@/components/room-provider";

export const metadata: Metadata = {
  title: { default: "Fieldwork — Independent, together.", template: "%s | Fieldwork" },
  description: "A considered space for independent people to find good projects, make clear agreements, and do meaningful work together.",
  applicationName: "Fieldwork",
  robots: { index: true, follow: true },
  openGraph: { title: "Fieldwork — Independent, together.", description: "Good work starts with good company. A community for independent people.", type: "website" }
};
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f5f5f7" }, { media: "(prefers-color-scheme: dark)", color: "#101011" }], colorScheme: "light dark" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeBootstrap }} /></head><body><a className="skip-link" href="#main">Skip to content</a><RoomProvider>{children}<SiteEffects /></RoomProvider></body></html>;
}
