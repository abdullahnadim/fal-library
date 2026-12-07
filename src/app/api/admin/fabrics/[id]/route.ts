import fs from "node:fs";
import path from "node:path";
import { del } from "@vercel/blob";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { fabricInputSchema } from "@/lib/validation";
import { buildFabricSlug } from "@/lib/slug";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const fabric = await prisma.fabric.findUnique({
    where: { id },
    include: {
      categories: { include: { category: true } },
      images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
    },
  });

  if (!fabric) {
    return NextResponse.json({ error: "Fabric not found." }, { status: 404 });
  }

  return NextResponse.json({ fabric });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const existing = await prisma.fabric.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Fabric not found." }, { status: 404 });
    }

    const body = await request.json();

    // Support quick status/featured partial updates
    if (body && body.quickUpdate === true) {
      const nextStatus =
        typeof body.status === "string" && ["DRAFT", "PUBLISHED", "ARCHIVED"].includes(body.status)
          ? body.status
          : existing.status;
      const nextFeatured =
        typeof body.isFeatured === "boolean" ? body.isFeatured : existing.isFeatured;

      const updated = await prisma.fabric.update({
        where: { id },
        data: {
          status: nextStatus,
          isPublished: nextStatus === "PUBLISHED",
          isFeatured: nextFeatured,
        },
      });
      return NextResponse.json({ fabric: updated });
    }

    const parsed = fabricInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.referenceNumber !== existing.referenceNumber) {
      const clash = await prisma.fabric.findUnique({
        where: { referenceNumber: data.referenceNumber },
      });
      if (clash && clash.id !== id) {
        return NextResponse.json(
          { error: `Reference Number "${data.referenceNumber}" is already assigned.` },
          { status: 409 }
        );
      }
    }

    let slug = existing.slug;
    if (
      data.referenceNumber !== existing.referenceNumber ||
      data.fabricName !== existing.fabricName
    ) {
      const candidate = buildFabricSlug(data.referenceNumber, data.fabricName);
      const slugClash = await prisma.fabric.findUnique({ where: { slug: candidate } });
      slug = slugClash && slugClash.id !== id ? `${candidate}-${id.slice(-4)}` : candidate;
    }

    const isPublished = data.status === "PUBLISHED";

    const updated = await prisma.$transaction(async (tx) => {
      await tx.fabricCategory.deleteMany({ where: { fabricId: id } });
      return tx.fabric.update({
        where: { id },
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
          images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        },
      });
    });

    return NextResponse.json({ fabric: updated });
  } catch (error) {
    console.error("Update fabric error:", error);
    return NextResponse.json({ error: "Failed to update fabric." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const fabric = await prisma.fabric.findUnique({
      where: { id },
      include: { images: true },
    });
    if (!fabric) {
      return NextResponse.json({ error: "Fabric not found." }, { status: 404 });
    }

    await prisma.fabric.delete({ where: { id } });

    // Clean up uploaded files (Vercel Blob or local disk; never delete shared sample assets)
    const blobUrlsToDelete: string[] = [];
    for (const img of fabric.images) {
      for (const relUrl of [img.imageUrl, img.originalUrl]) {
        if (!relUrl) continue;
        if (relUrl.startsWith("https://")) {
          blobUrlsToDelete.push(relUrl);
        } else if (
          relUrl.startsWith("/uploads/fabrics/") ||
          relUrl.startsWith("/uploads/originals/")
        ) {
          const fullPath = path.join(process.cwd(), "public", relUrl);
          if (fs.existsSync(fullPath)) {
            fs.unlinkSync(fullPath);
          }
        }
      }
    }

    if (blobUrlsToDelete.length > 0 && process.env.BLOB_READ_WRITE_TOKEN) {
      await del(blobUrlsToDelete).catch((err) =>
        console.warn("Blob delete warning:", err)
      );
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Delete fabric error:", error);
    return NextResponse.json({ error: "Failed to delete fabric." }, { status: 500 });
  }
}
