"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Arrow, Wordmark } from "@/components/brand/mark";
import { track } from "@/lib/analytics";

const LINKS = [
  { href: "/#publicos", label: "Para quién es" },
  { href: "/como-funciona", label: "Cómo funciona" },
  { href: "/#membresias", label: "Membresías" },
  { href: "/#profesionales", label: "Profesionales" },
  { href: "/#faq", label: "Preguntas" },
];

export function SiteNav() {
  const [scrolled, setScrolled] = useState(false);
  const [presence, setPresence] = useState<"admin" | "member" | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const isAuthenticated = presence !== null;
  const panelHref = presence === "admin" ? "/admin" : "/panel";

  useEffect(() => {
    const match = document.cookie.match(/(?:^|;\s*)hub_presence=(admin|member)/);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lee una cookie del navegador
    setPresence(match ? (match[1] as "admin" | "member") : null);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const close = () => dialog.current?.close();

  return (
    <header className="site-nav" data-scrolled={scrolled}>
      <nav aria-label="Principal" className="container-x flex h-[var(--nav-h)] items-center justify-between gap-4">
        <Link href="/" aria-label="HUB ENTRE RÍOS — inicio" className="rounded-md">
          <Wordmark />
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="btn btn-quiet">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <Link href={isAuthenticated ? panelHref : "/ingresar"} className="btn btn-quiet hidden sm:inline-flex">
            {isAuthenticated ? "Mi panel" : "Ingresar"}
          </Link>
          <Link
            href="/comenzar?perfil=proyecto"
            className="btn btn-primary btn-sm"
            onClick={() => track("cta_click", { cta_id: "presentar_proyecto", location: "nav" })}
          >
            <span className="sm:hidden">Presentar</span>
            <span className="hidden sm:inline">Presentar proyecto</span>
          </Link>
          <button
            type="button"
            className="btn btn-quiet lg:hidden"
            aria-label="Abrir menú"
            aria-haspopup="dialog"
            onClick={() => dialog.current?.showModal()}
          >
            <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
              <path d="M3 7h14M3 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </nav>

      <dialog ref={dialog} className="nav-sheet" aria-label="Menú" data-lenis-prevent onClick={(e) => e.target === dialog.current && close()}>
        <div className="nav-sheet__panel">
          <div className="flex h-[var(--nav-h)] items-center justify-between px-[var(--gutter)]">
            <Wordmark />
            <button type="button" className="btn btn-quiet" onClick={close} aria-label="Cerrar menú">
              <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
                <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <ul className="px-[var(--gutter)] pt-6">
            {LINKS.map((l, i) => (
              <li key={l.href} className="border-b border-line">
                <Link href={l.href} onClick={close} className="flex items-baseline justify-between py-5">
                  <span className="font-display text-4xl">{l.label}</span>
                  <span className="index-label">0{i + 1}</span>
                </Link>
              </li>
            ))}
            <li className="border-b border-line">
              <Link href={isAuthenticated ? panelHref : "/ingresar"} onClick={close} className="flex items-baseline justify-between py-5">
                <span className="font-display text-4xl">{isAuthenticated ? "Mi panel" : "Ingresar"}</span>
                <Arrow className="size-5 text-text-dim" direction="up-right" />
              </Link>
            </li>
          </ul>
          <div className="mt-auto grid gap-3 p-[var(--gutter)]">
            <Link href="/comenzar?perfil=proyecto" onClick={close} className="btn btn-primary w-full">
              Presentar mi proyecto <Arrow className="size-4" />
            </Link>
            <Link href="/comenzar" onClick={close} className="btn btn-ghost w-full">
              Formar parte de la red
            </Link>
          </div>
        </div>
      </dialog>
    </header>
  );
}
