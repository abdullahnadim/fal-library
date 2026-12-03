import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AdminFabricForm, type FabricFormData } from "@/components/AdminFabricForm";

export const dynamic = "force-dynamic";

export default async function EditFabricPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [fabric, categories] = await Promise.all([
    prisma.fabric.findUnique({
      where: { id },
      include: {
        categories: true,
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
      },
    }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
  ]);

  if (!fabric) {
    notFound();
  }

  const initialData: FabricFormData = {
    id: fabric.id,
    slug: fabric.slug,
    referenceNumber: fabric.referenceNumber,
    hangerReference: fabric.hangerReference ?? "",
    fabricName: fabric.fabricName,
    hangerPreparingDate: fabric.hangerPreparingDate ?? "",
    style: fabric.style ?? "",
    fabricConstruction: fabric.fabricConstruction ?? "",
    fabricComposition: fabric.fabricComposition ?? "",
    yarnCount: fabric.yarnCount ?? "",
    stitchLength: fabric.stitchLength ?? "",
    color: fabric.color ?? "",
    gsm: fabric.gsm !== null ? String(fabric.gsm) : "",
    foundGsm: fabric.foundGsm !== null ? String(fabric.foundGsm) : "",
    gsmText: fabric.gsmText ?? "",
    dyeingBatchNumber: fabric.dyeingBatchNumber ?? "",
    machineSpecification: fabric.machineSpecification ?? "",
    machineDiameter: fabric.machineDiameter ?? "",
    gauge: fabric.gauge ?? "",
    finishedWidth: fabric.finishedWidth ?? "",
    specialFinish: fabric.specialFinish ?? "",
    remarks: fabric.remarks ?? "",
    description: fabric.description ?? "",
    technicalNotes: fabric.technicalNotes ?? "",
    applications: fabric.applications ?? "",
    availableColors: fabric.availableColors ?? "",
    status: (fabric.status as FabricFormData["status"]) || "DRAFT",
    isFeatured: fabric.isFeatured,
    isDemo: fabric.isDemo,
    dataSource: (fabric.dataSource as FabricFormData["dataSource"]) || "MANUAL",
    categoryIds: fabric.categories.map((c) => c.categoryId),
    images: fabric.images,
  };

  return (
    <AdminFabricForm
      mode="edit"
      categories={categories}
      initialData={initialData}
    />
  );
}
