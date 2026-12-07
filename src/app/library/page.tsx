import { canAccessLibrary } from "@/lib/settings";
import { getActiveCategoriesWithCounts, queryPublishedCatalog } from "@/lib/catalog";
import { CatalogClient } from "@/components/CatalogClient";
import { LibraryGate } from "@/components/LibraryGate";

export const dynamic = "force-dynamic";

interface LibraryPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LibraryPage({ searchParams }: LibraryPageProps) {
  const hasDatabaseUrl = Boolean(
    process.env.DATABASE_URL ||
      process.env.DATABASE_URL_POOLED ||
      process.env.POSTGRES_URL
  );

  if (!hasDatabaseUrl) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F5F7] px-4">
        <div className="w-full max-w-lg rounded-md border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
          <img
            src="/brand/fal-logo.png"
            alt="Fashion Asia Limited Logo"
            className="mx-auto mb-4 h-16 w-16 object-contain"
          />
          <h1 className="text-xl font-bold text-[#17234B]">
            Database Connection Pending
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            The Digital Fabric Library is deployed, and just needs a free PostgreSQL database
            attached (`DATABASE_URL`) in Vercel Storage.
          </p>
          <p className="mt-4 rounded bg-[#F4F5F7] p-3 text-xs text-gray-600">
            In Vercel → Project <strong>fal-library</strong> → <strong>Storage</strong> →{" "}
            <strong>Create Database</strong> → select free <strong>Neon</strong> or{" "}
            <strong>Prisma Postgres</strong>, then redeploy. Tables and sample records will be
            created automatically.
          </p>
        </div>
      </div>
    );
  }

  const access = await canAccessLibrary();
  if (!access.allowed) {
    return (
      <LibraryGate
        reason={access.reason || "LOGIN_REQUIRED"}
        settings={access.settings}
      />
    );
  }

  const sp = await searchParams;
  const str = (key: string) => {
    const v = sp[key];
    return typeof v === "string" ? v : "";
  };
  const num = (key: string) => {
    const v = str(key);
    if (!v) return undefined;
    const parsed = Number(v);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  const initialQuery = {
    q: str("q"),
    category: str("category"),
    construction: str("construction"),
    composition: str("composition"),
    color: str("color"),
    yarnCount: str("yarnCount"),
    finishedWidth: str("finishedWidth"),
    diameter: str("diameter"),
    gauge: str("gauge"),
    minGsm: str("minGsm"),
    maxGsm: str("maxGsm"),
    page: Math.max(1, num("page") ?? 1),
  };

  const [categories, initialCatalog] = await Promise.all([
    getActiveCategoriesWithCounts(),
    queryPublishedCatalog({
      q: initialQuery.q || undefined,
      category: initialQuery.category || undefined,
      construction: initialQuery.construction || undefined,
      composition: initialQuery.composition || undefined,
      color: initialQuery.color || undefined,
      yarnCount: initialQuery.yarnCount || undefined,
      finishedWidth: initialQuery.finishedWidth || undefined,
      diameter: initialQuery.diameter || undefined,
      gauge: initialQuery.gauge || undefined,
      minGsm: num("minGsm"),
      maxGsm: num("maxGsm"),
      page: initialQuery.page,
      limit: 12,
    }),
  ]);

  return (
    <CatalogClient
      settings={access.settings}
      user={access.user}
      initialCategories={categories}
      initialCatalog={initialCatalog}
      initialQuery={initialQuery}
    />
  );
}
