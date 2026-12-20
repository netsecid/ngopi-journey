import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { Playfair_Display, DM_Sans, Poppins, Inter } from "next/font/google";
import "./globals.css";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import ThemeProvider from "@/components/ThemeProvider";
import DataProvider from "@/components/DataProvider";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  variable: "--font-poppins",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ngopi — your coffee journey",
  description:
    "A personal coffee journal: track beans, cafe visits, brews, gear, budget, and your coffee wrapped.",
  applicationName: "ngopi",
  appleWebApp: {
    capable: true,
    title: "ngopi",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fafaf8",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="auto"
      suppressHydrationWarning
      className={`${playfair.variable} ${dmSans.variable} ${poppins.variable} ${inter.variable}`}
    >
      <body className="min-h-dvh">
        <Script id="theme-init" strategy="beforeInteractive">
          {`(function(){try{var t=localStorage.getItem('ngopi_theme');if(t){document.documentElement.dataset.theme=t}}catch(e){}})();`}
        </Script>
        <Script id="install-prompt-capture" strategy="beforeInteractive">
          {`window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__deferredInstallPrompt=e;window.dispatchEvent(new Event('installpromptready'));});`}
        </Script>
        <ThemeProvider>
          <DataProvider>{children}</DataProvider>
        </ThemeProvider>
        <ServiceWorkerRegister />
        {/* Vercel Web Analytics — anonymous page-view counts only; no journal data */}
        <Analytics />
      </body>
    </html>
  );
}
