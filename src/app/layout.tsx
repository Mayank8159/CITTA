import type { Metadata, Viewport } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource/tiro-devanagari-sanskrit/400.css";
import "@fontsource/tiro-devanagari-sanskrit/400-italic.css";
import "./globals.css";
import { Shell } from "@/components/layout/shell";
import { siteName } from "@/lib/brand";

export const metadata: Metadata = {
  title: { default: `${siteName} | Intelligence in Impermanence`, template: `%s | ${siteName}` },
  description: "An experimental frontend for exploring transient cognitive states through a Buddhist-inspired engineering analogy.",
};
export const viewport: Viewport = { interactiveWidget: "resizes-content" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning><body><Shell>{children}</Shell></body></html>;
}
