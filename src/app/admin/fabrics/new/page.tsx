import { prisma } from "@/lib/prisma";
import { AdminFabricForm } from "@/components/AdminFabricForm";

export const dynamic = "force-dynamic";

export default async function NewFabricPage() {
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true },
  });

  return <AdminFabricForm mode="create" categories={categories} />;
}
