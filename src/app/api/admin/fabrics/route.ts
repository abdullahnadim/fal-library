import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { fabricInputSchema } from "@/lib/validation";
import { buildFabricSlug } from "@/lib/slug";

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const q = searchParams.get("q")?.trim().toLowerCase() ?? "";

  const fabrics = await prisma.fabric.findMany({
    where: status && status !== "ALL" ? { status } : undefined,
    orderBy: [{ updatedAt: "desc" }],
    include: {
      categories: {
        include: { category: { select: { id: true, name: true, slug: true } } },
      },
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
      },
    },
  });

  const filtered = q
    ? fabrics.filter((f) => {
        const blob = [
          f.referenceNumber,
          f.fabricName,
          f.fabricComposition,
          f.fabricConstruction,
          f.color,
          f.gsmText,
          f.style,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return blob.includes(q);
      })
    : fabrics;

  return NextResponse.json({ fabrics: filtered });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = fabricInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const existingRef = await prisma.fabric.findUnique({
      where: { referenceNumber: data.referenceNumber },
    });
    if (existingRef) {
      return NextResponse.json(
        { error: `Reference Number "${data.referenceNumber}" already exists.` },
        { status: 409 }
      );
    }

    let slug = buildFabricSlug(data.referenceNumber, data.fabricName);
    const existingSlug = await prisma.fabric.findUnique({ where: { slug } });
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString(36)}`;
    }

    const isPublished = data.status === "PUBLISHED";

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
        gsmText: data.gsmText || (data.gsm ? String(data.gsm) : null),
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
        isPublished,
        isFeatured: data.isFeatured,
        isDemo: data.isDemo,
        dataSource: data.dataSource,
        ocrMetadata: data.ocrMetadata,
        categories: {
          create: data.categoryIds.map((catId, idx) => ({
            categoryId: catId,
            isPrimary: idx === 0,
          })),
        },
      },
      include: {
        categories: { include: { category: true } },
        images: true,
      },
    });

    return NextResponse.json({ fabric: created }, { status: 201 });
  } catch (error) {
    console.error("Create fabric error:", error);
    return NextResponse.json({ error: "Failed to create fabric." }, { status: 500 });
  }
}
