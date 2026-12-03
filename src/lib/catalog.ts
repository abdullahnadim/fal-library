import { prisma } from "./prisma";

export interface CatalogQueryParams {
  q?: string;
  category?: string;
  construction?: string;
  composition?: string;
  color?: string;
  yarnCount?: string;
  finishedWidth?: string;
  diameter?: string;
  gauge?: string;
  minGsm?: number;
  maxGsm?: number;
  page?: number;
  limit?: number;
}

export interface CatalogFabricItem {
  id: string;
  referenceNumber: string;
  hangerReference: string | null;
  fabricName: string;
  slug: string;
  hangerPreparingDate: string | null;
  style: string | null;
  fabricConstruction: string | null;
  fabricComposition: string | null;
  yarnCount: string | null;
  stitchLength: string | null;
  color: string | null;
  gsm: number | null;
  foundGsm: number | null;
  gsmText: string | null;
  dyeingBatchNumber: string | null;
  machineSpecification: string | null;
  machineDiameter: string | null;
  gauge: string | null;
  finishedWidth: string | null;
  specialFinish: string | null;
  remarks: string | null;
  description: string | null;
  technicalNotes: string | null;
  applications: string | null;
  availableColors: string | null;
  isFeatured: boolean;
  isDemo: boolean;
  dataSource: string;
  updatedAt: Date;
  categories: {
    isPrimary: boolean;
    category: {
      id: string;
      name: string;
      slug: string;
    };
  }[];
  images: {
    id: string;
    imageUrl: string;
    originalUrl: string | null;
    imageType: string;
    altText: string | null;
    sortOrder: number;
    isPrimary: boolean;
  }[];
}

export interface AvailableFilterOptions {
  constructions: string[];
  compositions: string[];
  colors: string[];
  yarnCounts: string[];
  finishedWidths: string[];
  diameters: string[];
  gauges: string[];
  gsmMin: number | null;
  gsmMax: number | null;
}

function buildSearchableBlob(fabric: CatalogFabricItem): string {
  const catNames = fabric.categories.map((c) => c.category.name).join(" ");
  const gsmVariations = [
    fabric.gsm ? `${fabric.gsm} gsm ${fabric.gsm}gsm` : "",
    fabric.foundGsm ? `${fabric.foundGsm} gsm` : "",
    fabric.gsmText ?? "",
  ].join(" ");
  const mcVariations = [
    fabric.machineSpecification ?? "",
    fabric.machineDiameter ? `dia ${fabric.machineDiameter} ${fabric.machineDiameter}` : "",
    fabric.gauge ? `gauge ${fabric.gauge} ${fabric.gauge}` : "",
  ].join(" ");

  return [
    fabric.referenceNumber,
    fabric.hangerReference,
    fabric.fabricName,
    fabric.style,
    fabric.fabricConstruction,
    fabric.fabricComposition,
    fabric.yarnCount,
    fabric.stitchLength,
    fabric.color,
    gsmVariations,
    fabric.dyeingBatchNumber,
    mcVariations,
    fabric.finishedWidth,
    fabric.specialFinish,
    fabric.remarks,
    fabric.description,
    catNames,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function uniqueSorted(values: (string | null | undefined)[]): string[] {
  const set = new Set<string>();
  for (const val of values) {
    const trimmed = val?.trim();
    if (trimmed) set.add(trimmed);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export async function getActiveCategoriesWithCounts() {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      fabrics: {
        where: {
          fabric: {
            status: "PUBLISHED",
            isPublished: true,
          },
        },
        select: { fabricId: true },
      },
    },
  });

  return categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    description: cat.description,
    imageUrl: cat.imageUrl,
    sortOrder: cat.sortOrder,
    fabricCount: cat.fabrics.length,
  }));
}

export async function queryPublishedCatalog(params: CatalogQueryParams) {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(48, Math.max(1, params.limit ?? 12));

  // Fetch all published records with relations for exact dynamic filter extraction & multi-field search
  const allPublished = (await prisma.fabric.findMany({
    where: {
      status: "PUBLISHED",
      isPublished: true,
    },
    orderBy: [{ isFeatured: "desc" }, { updatedAt: "desc" }],
    include: {
      categories: {
        include: {
          category: {
            select: { id: true, name: true, slug: true, isActive: true },
          },
        },
      },
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
      },
    },
  })) as CatalogFabricItem[];

  // Build available filter options ONLY from actual published database records
  const gsmValues = allPublished
    .map((f) => f.gsm)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v));

  const filterOptions: AvailableFilterOptions = {
    constructions: uniqueSorted(allPublished.map((f) => f.fabricConstruction)),
    compositions: uniqueSorted(allPublished.map((f) => f.fabricComposition)),
    colors: uniqueSorted(allPublished.map((f) => f.color)),
    yarnCounts: uniqueSorted(allPublished.map((f) => f.yarnCount)),
    finishedWidths: uniqueSorted(allPublished.map((f) => f.finishedWidth)),
    diameters: uniqueSorted(allPublished.map((f) => f.machineDiameter)),
    gauges: uniqueSorted(allPublished.map((f) => f.gauge)),
    gsmMin: gsmValues.length > 0 ? Math.min(...gsmValues) : null,
    gsmMax: gsmValues.length > 0 ? Math.max(...gsmValues) : null,
  };

  // Apply search and filters together
  const queryText = params.q?.trim().toLowerCase() ?? "";
  const queryTokens = queryText ? queryText.split(/\s+/).filter(Boolean) : [];

  const filtered = allPublished.filter((fabric) => {
    if (params.category) {
      const hasCategory = fabric.categories.some(
        (c) => c.category.slug === params.category || c.category.id === params.category
      );
      if (!hasCategory) return false;
    }

    if (
      params.construction &&
      (fabric.fabricConstruction ?? "").toLowerCase() !== params.construction.toLowerCase()
    ) {
      return false;
    }

    if (
      params.composition &&
      !(fabric.fabricComposition ?? "").toLowerCase().includes(params.composition.toLowerCase())
    ) {
      return false;
    }

    if (params.color && (fabric.color ?? "").toLowerCase() !== params.color.toLowerCase()) {
      return false;
    }

    if (
      params.yarnCount &&
      (fabric.yarnCount ?? "").toLowerCase() !== params.yarnCount.toLowerCase()
    ) {
      return false;
    }

    if (
      params.finishedWidth &&
      (fabric.finishedWidth ?? "").toLowerCase() !== params.finishedWidth.toLowerCase()
    ) {
      return false;
    }

    if (
      params.diameter &&
      (fabric.machineDiameter ?? "").toLowerCase() !== params.diameter.toLowerCase()
    ) {
      return false;
    }

    if (params.gauge && (fabric.gauge ?? "").toLowerCase() !== params.gauge.toLowerCase()) {
      return false;
    }

    if (typeof params.minGsm === "number" && Number.isFinite(params.minGsm)) {
      if (fabric.gsm === null || fabric.gsm < params.minGsm) return false;
    }

    if (typeof params.maxGsm === "number" && Number.isFinite(params.maxGsm)) {
      if (fabric.gsm === null || fabric.gsm > params.maxGsm) return false;
    }

    if (queryTokens.length > 0) {
      const blob = buildSearchableBlob(fabric);
      // Every token must match somewhere in the fabric's searchable fields (supports "200 GSM", "53% Cotton", etc.)
      if (!blob.includes(queryText)) {
        const allTokensMatch = queryTokens.every((tok) => blob.includes(tok));
        if (!allTokensMatch) return false;
      }
    }

    return true;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const items = filtered.slice(start, start + limit);

  return {
    items,
    total,
    page: safePage,
    limit,
    totalPages,
    filterOptions,
  };
}

export async function getPublishedFabricDetail(slugOrId: string, includeUnpublished = false) {
  const whereClause = includeUnpublished
    ? { OR: [{ slug: slugOrId }, { id: slugOrId }, { referenceNumber: slugOrId }] }
    : {
        AND: [
          { status: "PUBLISHED", isPublished: true },
          { OR: [{ slug: slugOrId }, { id: slugOrId }, { referenceNumber: slugOrId }] },
        ],
      };

  const fabric = await prisma.fabric.findFirst({
    where: whereClause,
    include: {
      categories: {
        include: {
          category: { select: { id: true, name: true, slug: true } },
        },
      },
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
      },
    },
  });

  if (!fabric) return null;

  // Ordered published list for prev/next navigation
  const allOrdered = await prisma.fabric.findMany({
    where: { status: "PUBLISHED", isPublished: true },
    orderBy: [{ isFeatured: "desc" }, { updatedAt: "desc" }],
    select: { id: true, slug: true, referenceNumber: true, fabricName: true },
  });

  const currentIndex = allOrdered.findIndex((f) => f.id === fabric.id);
  const prevFabric = currentIndex > 0 ? allOrdered[currentIndex - 1] : null;
  const nextFabric =
    currentIndex >= 0 && currentIndex < allOrdered.length - 1 ? allOrdered[currentIndex + 1] : null;

  const categoryIds = fabric.categories.map((c) => c.categoryId);
  const relatedFabrics = await prisma.fabric.findMany({
    where: {
      id: { not: fabric.id },
      status: "PUBLISHED",
      isPublished: true,
      ...(categoryIds.length > 0
        ? { categories: { some: { categoryId: { in: categoryIds } } } }
        : {}),
    },
    take: 4,
    orderBy: [{ isFeatured: "desc" }, { updatedAt: "desc" }],
    include: {
      categories: {
        include: { category: { select: { id: true, name: true, slug: true } } },
      },
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
      },
    },
  });

  return {
    fabric,
    prevFabric,
    nextFabric,
    relatedFabrics,
  };
}
