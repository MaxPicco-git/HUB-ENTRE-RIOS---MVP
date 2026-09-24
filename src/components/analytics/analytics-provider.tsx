"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import Link from "next/link";
import { captureAttribution, CONSENT_KEY, hasThirdPartyConsent, track } from "@/lib/analytics";

const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID;

export function AnalyticsProvider() {
  const pathname = usePathname();
  const [consent, setConsent] = useState<"unknown" | "necessary" | "all">("unknown");

  useEffect(() => {
    captureAttribution();
    try {
      const stored = window.localStorage.getItem(CONSENT_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza con almacenamiento del navegador
      setConsent(stored === "all" || stored === "necessary" ? stored : "unknown");
    } catch {
      setConsent("necessary");
    }
  }, []);

  useEffect(() => {
    track("page_view");
  }, [pathname]);

  const choose = (value: "necessary" | "all") => {
    try {
      window.localStorage.setItem(CONSENT_KEY, value);
    } catch {}
    setConsent(value);
  };

  const isPrivateArea = pathname.startsWith("/admin") || pathname.startsWith("/panel");

  return (
    <>
      {GTM_ID && consent === "all" && hasThirdPartyConsent() && !isPrivateArea ? (
        <Script id="gtm" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`}
        </Script>
      ) : null}

      {consent === "unknown" && !isPrivateArea ? (
        <div
          role="region"
          aria-label="Preferencias de privacidad"
          className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-xl bg-ink-850/95 p-4 shadow-2xl ring-1 ring-line-strong backdrop-blur md:bottom-5 md:p-5"
        >
          <p className="text-[0.9375rem] leading-snug text-text-dim">
            Usamos almacenamiento propio para que el sitio funcione y para medir su uso de forma anónima. Con tu permiso, también
            herramientas de terceros para medir campañas.{" "}
            <Link href="/privacidad" className="text-text underline underline-offset-4">
              Más información
            </Link>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => choose("necessary")}>
              Solo necesarias
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => choose("all")}>
              Aceptar todas
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
