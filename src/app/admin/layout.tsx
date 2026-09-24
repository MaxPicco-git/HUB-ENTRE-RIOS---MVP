import { PlatformShell } from "@/components/platform/shell";
import { requireUser } from "@/server/auth/session";

export const metadata = { title: { default: "Administración", template: "%s · Admin HUB" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(["admin"], "/admin");
  return (
    <PlatformShell
      user={user}
      nav={[
        { href: "/admin", label: "Proyectos", exact: true, match: ["/admin/proyectos"] },
        { href: "/admin/red", label: "Red y leads" },
        { href: "/admin/directorio", label: "Directorio" },
        { href: "/admin/metodologia", label: "Metodología" },
      ]}
    >
      {children}
    </PlatformShell>
  );
}
