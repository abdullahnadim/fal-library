import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { fabricInputSchema } from "@/lib/validation";
import { buildFabricSlug } from "@/lib/slug";

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const rows = Array.isArray(body?.rows) ? body.rows : [];
    if (rows.length === 0) {
      return NextResponse.json({ error: "No valid rows provided." }, { status: 400 });
    }

    const imported: { referenceNumber: string; id: string }[] = [];
    const rejected: { rowNumber?: number; referenceNumber?: string; reason: string }[] = [];

    for (const row of rows) {
      const parsed = fabricInputSchema.safeParse({
        referenceNumber: row.referenceNumber,
        hangerReference: row.hangerReference,
        fabricName: row.fabricName,
        hangerPreparingDate: row.hangerPreparingDate,
        style: row.style,
        fabricConstruction: row.fabricConstruction,
        fabricComposition: row.fabricComposition,
        yarnCount: row.yarnCount,
        stitchLength: row.stitchLength,
        color: row.color,
        gsm: row.gsm,
        foundGsm: row.foundGsm,
        gsmText: row.gsmText,
        dyeingBatchNumber: row.dyeingBatchNumber,
        machineSpecification: row.machineSpecification,
        machineDiameter: row.machineDiameter,
        gauge: row.gauge,
        finishedWidth: row.finishedWidth,
        specialFinish: row.specialFinish,
        remarks: row.remarks,
        description: row.description,
        technicalNotes: row.technicalNotes,
        applications: row.applications,
        availableColors: row.availableColors,
        status: row.status || "DRAFT",
        isFeatured: false,
        isDemo: false,
        dataSource: "CSV_IMPORT",
        categoryIds: Array.isArray(row.matchedCategoryIds)
          ? row.matchedCategoryIds
          : [],
      });

      if (!parsed.success) {
        rejected.push({
          rowNumber: row.rowNumber,
          referenceNumber: row.referenceNumber,
          reason: "Validation failed on server.",
        });
        continue;
      }

      const data = parsed.data;
      const exists = await prisma.fabric.findUnique({
        where: { referenceNumber: data.referenceNumber },
      });
      if (exists) {
        rejected.push({
          rowNumber: row.rowNumber,
          referenceNumber: data.referenceNumber,
          reason: `Duplicate Reference Number "${data.referenceNumber}".`,
        });
        continue;
      }

      let slug = buildFabricSlug(data.referenceNumber, data.fabricName);
      const slugExists = await prisma.fabric.findUnique({ where: { slug } });
      if (slugExists) {
        slug = `${slug}-${Date.now().toString(36)}`;
      }

      const created = await prisma.fabric.create({
        data: {
          referenceNumber: data.referenceNumber,
          hangerReference: data.hangerReference,
          fabricName: data.fabricName,
          slug,
          hangerPreparingDate: data.hangerPreparingDate,
          style: data.style,
          fabricConstruction: data.fabricConstruction,
          fabricComposition: data.fabricComposition,
          yarnCount: data.yarnCount,
          stitchLength: data.stitchLength,
          color: data.color,
          gsm: data.gsm,
          foundGsm: data.foundGsm,
          gsmText: data.gsmText,
          dyeingBatchNumber: data.dyeingBatchNumber,
          machineSpecification: data.machineSpecification,
          machineDiameter: data.machineDiameter,
          gauge: data.gauge,
          finishedWidth: data.finishedWidth,
          specialFinish: data.specialFinish,
          remarks: data.remarks,
          description: data.description,
          technicalNotes: data.technicalNotes,
          applications: data.applications,
          availableColors: data.availableColors,
          status: data.status,
          isPublished: data.status === "PUBLISHED",
          dataSource: "CSV_IMPORT",
          categories: {
            create: data.categoryIds.map((catId, idx) => ({
              categoryId: catId,
              isPrimary: idx === 0,
            })),
          },
        },
      });

      imported.push({ referenceNumber: created.referenceNumber, id: created.id });
    }

    return NextResponse.json({
      importedCount: imported.length,
      rejectedCount: rejected.length,
      imported,
      rejected,
    });
  } catch (error) {
    console.error("Import confirm error:", error);
    return NextResponse.json({ error: "Bulk import failed." }, { status: 500 });
  }
}
