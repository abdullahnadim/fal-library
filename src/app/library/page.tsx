import { canAccessLibrary } from "@/lib/settings";
import { getActiveCategoriesWithCounts, queryPublishedCatalog } from "@/lib/catalog";
import { CatalogClient } from "@/components/CatalogClient";
import { LibraryGate } from "@/components/LibraryGate";

export const dynamic = "force-dynamic";

interface LibraryPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LibraryPage({ searchParams }: LibraryPageProps) {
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
