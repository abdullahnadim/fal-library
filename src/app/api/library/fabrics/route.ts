import { NextResponse } from "next/server";
import { canAccessLibrary } from "@/lib/settings";
import { queryPublishedCatalog } from "@/lib/catalog";

export async function GET(request: Request) {
  const access = await canAccessLibrary();
  if (!access.allowed) {
    return NextResponse.json(
      { error: "Access restricted", reason: access.reason },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const parseNum = (key: string) => {
    const raw = searchParams.get(key);
    if (!raw) return undefined;
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  };

  const result = await queryPublishedCatalog({
    q: searchParams.get("q") ?? undefined,
    category: searchParams.get("category") ?? undefined,
    construction: searchParams.get("construction") ?? undefined,
    composition: searchParams.get("composition") ?? undefined,
    color: searchParams.get("color") ?? undefined,
    yarnCount: searchParams.get("yarnCount") ?? undefined,
    finishedWidth: searchParams.get("finishedWidth") ?? undefined,
    diameter: searchParams.get("diameter") ?? undefined,
    gauge: searchParams.get("gauge") ?? undefined,
    minGsm: parseNum("minGsm"),
    maxGsm: parseNum("maxGsm"),
    page: parseNum("page"),
    limit: parseNum("limit"),
  });

  return NextResponse.json(result);
}
