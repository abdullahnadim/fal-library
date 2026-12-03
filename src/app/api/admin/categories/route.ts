import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { categoryInputSchema } from "@/lib/validation";
import { slugify } from "@/lib/slug";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { fabrics: true } },
    },
  });

  return NextResponse.json({ categories });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = categoryInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const slug = slugify(parsed.data.name);
    if (!slug) {
      return NextResponse.json({ error: "Invalid category name." }, { status: 400 });
    }

    const existing = await prisma.category.findFirst({
      where: { OR: [{ name: parsed.data.name }, { slug }] },
    });
    if (existing) {
      return NextResponse.json(
        { error: `Category "${parsed.data.name}" already exists.` },
        { status: 409 }
      );
    }

    const maxOrder = await prisma.category.aggregate({ _max: { sortOrder: true } });
    const sortOrder = parsed.data.sortOrder || (maxOrder._max.sortOrder ?? 0) + 1;

    const created = await prisma.category.create({
      data: {
        name: parsed.data.name,
        slug,
        description: parsed.data.description,
        imageUrl: parsed.data.imageUrl,
        sortOrder,
        isActive: parsed.data.isActive,
      },
      include: { _count: { select: { fabrics: true } } },
    });

    return NextResponse.json({ category: created }, { status: 201 });
  } catch (error) {
    console.error("Create category error:", error);
    return NextResponse.json({ error: "Failed to create category." }, { status: 500 });
  }
}
