import { PlatformShell } from "@/components/platform/shell";
import { requireUser } from "@/server/auth/session";

export const metadata = { robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(undefined, "/panel");
  return (
    <PlatformShell
      user={user}
      nav={
        user.role === "admin"
          ? [
              { href: "/panel", label: "Mi panel", exact: true },
              { href: "/admin", label: "Administración" },
            ]
          : [{ href: "/panel", label: "Mis proyectos" }]
      }
    >
      {children}
    </PlatformShell>
  );
}
