import type { Metadata } from "next";
import { Figtree, IBM_Plex_Mono, Schibsted_Grotesk } from "next/font/google";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const ui = Schibsted_Grotesk({ variable: "--font-sans", subsets: ["latin", "latin-ext"] });
const code = IBM_Plex_Mono({ variable: "--font-code", subsets: ["latin"], weight: ["400", "500"] });
// Stand-in for Spotify's own typeface in the preview.
const preview = Figtree({ variable: "--font-preview", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "reskin studio",
  description: "Design themes for the Spotify desktop app",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${ui.variable} ${code.variable} ${preview.variable} h-full antialiased`} style={{ ["--font-figures" as string]: "var(--font-sans)" }}>
      <body className="min-h-full font-sans">
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster position="bottom-center" />
      </body>
    </html>
  );
}
