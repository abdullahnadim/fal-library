import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";
import { put, del } from "@vercel/blob";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { IMAGE_TYPE_VALUES } from "@/lib/validation";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15MB

export async function POST(
  request: Request,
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

    const formData = await request.formData();
    const files = formData.getAll("files").filter((item): item is File => item instanceof File);
    const singleFile = formData.get("file");
    if (singleFile instanceof File) {
      files.push(singleFile);
    }

    if (files.length === 0) {
      return NextResponse.json({ error: "No image files provided." }, { status: 400 });
    }

    const rawImageType = String(formData.get("imageType") || "MAIN_SWATCH");
    const imageType = IMAGE_TYPE_VALUES.includes(
      rawImageType as (typeof IMAGE_TYPE_VALUES)[number]
    )
      ? rawImageType
      : "MAIN_SWATCH";
    const altText = String(formData.get("altText") || "").trim() || null;
    const markAsPrimary = formData.get("isPrimary") === "true";

    const useVercelBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
    const fabricsDir = path.join(process.cwd(), "public", "uploads", "fabrics");
    const originalsDir = path.join(process.cwd(), "public", "uploads", "originals");
    if (!useVercelBlob) {
      fs.mkdirSync(fabricsDir, { recursive: true });
      fs.mkdirSync(originalsDir, { recursive: true });
    }

    let nextOrder =
      fabric.images.length > 0
        ? Math.max(...fabric.images.map((i) => i.sortOrder)) + 1
        : 0;

    if (markAsPrimary) {
      await prisma.fabricImage.updateMany({
        where: { fabricId: id },
        data: { isPrimary: false },
      });
    }

    const createdImages = [];

    for (let idx = 0; idx < files.length; idx++) {
      const file = files[idx];
      if (!ALLOWED_MIME_TYPES.has(file.type)) {
        return NextResponse.json(
          {
            error: `Unsupported file type "${file.type}". Allowed formats: JPG, JPEG, PNG, WebP.`,
          },
          { status: 400 }
        );
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          { error: `File "${file.name}" exceeds 15MB maximum limit.` },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const uniqueId = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const safeExt = ["jpg", "jpeg", "png", "webp"].includes(ext) ? ext : "jpg";

      const originalFileName = `${fabric.slug}-${uniqueId}.${safeExt}`;
      const optimizedFileName = `${fabric.slug}-${uniqueId}.webp`;

      const optimizedBuffer = await sharp(buffer)
        .rotate() // respect EXIF orientation
        .resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 88 })
        .toBuffer();

      let imageUrl: string;
      let originalUrl: string;

      if (useVercelBlob) {
        const [origBlob, optBlob] = await Promise.all([
          put(`originals/${originalFileName}`, buffer, {
            access: "public",
            contentType: file.type,
          }),
          put(`fabrics/${optimizedFileName}`, optimizedBuffer, {
            access: "public",
            contentType: "image/webp",
          }),
        ]);
        originalUrl = origBlob.url;
        imageUrl = optBlob.url;
      } else {
        fs.writeFileSync(path.join(originalsDir, originalFileName), buffer);
        fs.writeFileSync(path.join(fabricsDir, optimizedFileName), optimizedBuffer);
        originalUrl = `/uploads/originals/${originalFileName}`;
        imageUrl = `/uploads/fabrics/${optimizedFileName}`;
      }

      const shouldBePrimary =
        (markAsPrimary && idx === 0) || (fabric.images.length === 0 && idx === 0);

      const saved = await prisma.fabricImage.create({
        data: {
          fabricId: id,
          imageUrl,
          originalUrl,
          imageType,
          altText: altText || `${fabric.fabricName} (${fabric.referenceNumber})`,
          sortOrder: nextOrder++,
          isPrimary: shouldBePrimary,
        },
      });
      createdImages.push(saved);
    }

    return NextResponse.json({ images: createdImages }, { status: 201 });
  } catch (error) {
    console.error("Image upload error:", error);
    return NextResponse.json({ error: "Failed to upload fabric images." }, { status: 500 });
  }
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
    const body = await request.json();

    if (typeof body?.setPrimaryImageId === "string") {
      const targetId = body.setPrimaryImageId;
      await prisma.$transaction([
        prisma.fabricImage.updateMany({
          where: { fabricId: id },
          data: { isPrimary: false },
        }),
        prisma.fabricImage.update({
          where: { id: targetId, fabricId: id },
          data: { isPrimary: true },
        }),
      ]);
    }

    if (Array.isArray(body?.orderedIds)) {
      await prisma.$transaction(
        body.orderedIds.map((imgId: string, idx: number) =>
          prisma.fabricImage.update({
            where: { id: imgId, fabricId: id },
            data: { sortOrder: idx },
          })
        )
      );
    }

    if (typeof body?.imageId === "string") {
      await prisma.fabricImage.update({
        where: { id: body.imageId, fabricId: id },
        data: {
          ...(typeof body.imageType === "string" ? { imageType: body.imageType } : {}),
          ...(typeof body.altText === "string" ? { altText: body.altText } : {}),
        },
      });
    }

    const images = await prisma.fabricImage.findMany({
      where: { fabricId: id },
      orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
    });

    return NextResponse.json({ images });
  } catch (error) {
    console.error("Update image order error:", error);
    return NextResponse.json({ error: "Failed to update image settings." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const imageId = searchParams.get("imageId");
    if (!imageId) {
      return NextResponse.json({ error: "imageId is required" }, { status: 400 });
    }

    const image = await prisma.fabricImage.findFirst({
      where: { id: imageId, fabricId: id },
    });
    if (!image) {
      return NextResponse.json({ error: "Image not found." }, { status: 404 });
    }

    await prisma.fabricImage.delete({ where: { id: imageId } });

    const blobUrlsToDelete: string[] = [];
    for (const relUrl of [image.imageUrl, image.originalUrl]) {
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

    if (blobUrlsToDelete.length > 0 && process.env.BLOB_READ_WRITE_TOKEN) {
      await del(blobUrlsToDelete).catch((err) =>
        console.warn("Blob delete warning:", err)
      );
    }

    if (image.isPrimary) {
      const nextImg = await prisma.fabricImage.findFirst({
        where: { fabricId: id },
        orderBy: { sortOrder: "asc" },
      });
      if (nextImg) {
        await prisma.fabricImage.update({
          where: { id: nextImg.id },
          data: { isPrimary: true },
        });
      }
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Delete image error:", error);
    return NextResponse.json({ error: "Failed to delete image." }, { status: 500 });
  }
}
