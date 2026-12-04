import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import { LogoMark } from "@/components/Lamp";
import { SITE_NAME, SITE_URL } from "@/lib/meta";
import "./globals.css";

const serif = Instrument_Serif({ variable: "--font-instrument-serif", subsets: ["latin"], weight: "400" });
const sans = Inter({ variable: "--font-inter", subsets: ["latin"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL), // share links and canonical URLs use the main address
  title: { default: "Lightout · Tokenized stocks when Wall Street is closed", template: "%s · Lightout" },
  description: "Tokenized stock prices on Solana, and what happened in past weekends while Wall Street was closed.",
  openGraph: { siteName: SITE_NAME, type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0a0a0a" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: Chrome on iOS adds attributes to <html> (e.g. __gcrremoteframetoken) before React loads.
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <header className="flex items-center justify-between py-5 md:py-6">
            <Link href="/" className="flex items-center gap-2.5" aria-label="Lightout, home">
              <LogoMark className="h-6 w-auto" />
              <span className="font-serif text-2xl leading-none tracking-tight">Lightout</span>
            </Link>
            <nav className="flex gap-6 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
              <Link href="/finding" className="transition-colors hover:text-lilac">Finding</Link>
              <Link href="/method" className="transition-colors hover:text-lilac">Method</Link>
              <Link href="/about" className="transition-colors hover:text-lilac">About</Link>
            </nav>
          </header>

          <main>{children}</main>

          <footer className="mt-12 border-t border-line py-8 md:mt-16 font-mono text-[11px] tracking-wide text-muted">
            Historical averages, not investment advice. Data: CoinGecko.
          </footer>
        </div>
      </body>
    </html>
  );
}
