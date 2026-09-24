import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { AnalyticsProvider } from "@/components/analytics/analytics-provider";
import { SITE } from "@/lib/site";
import { MOTION_BOOTSTRAP } from "@/lib/motion-preference";
import "./globals.css";

const coolvetica = localFont({
  src: "./fonts/coolvetica-book.woff2",
  variable: "--font-coolvetica",
  weight: "400",
  display: "swap",
  fallback: ["Helvetica Neue", "Arial", "sans-serif"],
});

const coolveticaLight = localFont({
  src: "./fonts/coolvetica-extralight.woff2",
  variable: "--font-coolvetica-light",
  weight: "200",
  display: "swap",
  fallback: ["Helvetica Neue", "Arial", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} — Hacemos que los proyectos sucedan`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: ["Entre Ríos", "emprendimientos", "PyMEs", "desarrollo productivo", "innovación", "diagnóstico de proyectos", "financiamiento", "profesionales"],
  openGraph: {
    type: "website",
    locale: SITE.locale,
    siteName: SITE.name,
    title: `${SITE.name} — Hacemos que los proyectos sucedan`,
    description: SITE.description,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: SITE.name, description: SITE.description },
  alternates: { canonical: "/" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#1b1b1b",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={`${coolvetica.variable} ${coolveticaLight.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: MOTION_BOOTSTRAP }} />
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important;clip-path:none!important}`}</style>
        </noscript>
        <a href="#contenido" className="skip-link">
          Saltar al contenido
        </a>
        {children}
        <AnalyticsProvider />
      </body>
    </html>
  );
}
