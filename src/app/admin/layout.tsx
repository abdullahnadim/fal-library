import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  if (!admin) {
    const adminCount = await prisma.user
      .count({ where: { role: "ADMIN" } })
      .catch(() => 1);
    if (adminCount === 0) {
      redirect("/setup");
    }
    redirect("/login?next=/admin");
  }

  return <AdminShell user={admin}>{children}</AdminShell>;
}
