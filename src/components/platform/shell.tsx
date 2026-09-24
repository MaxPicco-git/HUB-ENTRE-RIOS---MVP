import Link from "next/link";
import { Wordmark } from "@/components/brand/mark";
import { logoutAction } from "@/app/actions/auth";
import type { SessionUser } from "@/server/auth/session";
import { ShellNav } from "./shell-nav";
import "./platform.css";

export type NavItem = { href: string; label: string; exact?: boolean; match?: string[] };

const ROLE_LABEL: Record<SessionUser["role"], string> = {
  admin: "Administración",
  entrepreneur: "Emprendedor",
  professional: "Profesional",
  company: "Empresa",
  investor: "Inversor",
  institution: "Institución",
};

export function PlatformShell({ user, nav, children }: { user: SessionUser; nav: NavItem[]; children: React.ReactNode }) {
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  return (
    <div className="platform">
      <header className="platform__bar">
        <div className="platform__bar-inner">
          <Link href={user.role === "admin" ? "/admin" : "/panel"} className="rounded-md" aria-label="Inicio de la plataforma">
            <Wordmark />
          </Link>
          <ShellNav items={nav} />
          <details className="user-menu">
            <summary aria-label="Menú de cuenta">
              <span className="user-menu__avatar" aria-hidden="true">
                {initials}
              </span>
              <span className="hidden text-left leading-tight md:grid">
                <span className="text-[0.9375rem]">{user.name}</span>
                <span className="text-xs text-text-faint">{ROLE_LABEL[user.role]}</span>
              </span>
            </summary>
            <div className="user-menu__panel">
              <p className="px-3 pt-2 pb-1 text-sm text-text-dim">{user.email}</p>
              <Link href="/" className="user-menu__item">
                Ir al sitio
              </Link>
              <form action={logoutAction}>
                <button type="submit" className="user-menu__item w-full text-left">
                  Cerrar sesión
                </button>
              </form>
            </div>
          </details>
        </div>
      </header>
      <main id="contenido" className="platform__main">
        {children}
      </main>
    </div>
  );
}
