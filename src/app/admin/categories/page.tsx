import { prisma } from "@/lib/prisma";
import { AdminCategoriesClient } from "@/components/AdminCategoriesClient";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { fabrics: true } },
    },
  });

  return <AdminCategoriesClient initialCategories={categories} />;
}
