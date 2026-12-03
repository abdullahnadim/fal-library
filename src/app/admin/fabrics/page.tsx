import { prisma } from "@/lib/prisma";
import { AdminFabricsClient } from "@/components/AdminFabricsClient";

export const dynamic = "force-dynamic";

export default async function AdminFabricsPage() {
  const fabrics = await prisma.fabric.findMany({
    orderBy: [{ updatedAt: "desc" }],
    include: {
      categories: {
        include: { category: { select: { id: true, name: true } } },
      },
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        select: { id: true, imageUrl: true },
      },
    },
  });

  const serialized = fabrics.map((f) => ({
    ...f,
    updatedAt: f.updatedAt.toISOString(),
  }));

  return <AdminFabricsClient initialFabrics={serialized} />;
}
