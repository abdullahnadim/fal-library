import { NextResponse } from "next/server";
import { canAccessLibrary } from "@/lib/settings";
import { getActiveCategoriesWithCounts } from "@/lib/catalog";

export async function GET() {
  const access = await canAccessLibrary();
  if (!access.allowed) {
    return NextResponse.json(
      { error: "Access restricted", reason: access.reason },
      { status: 401 }
    );
  }

  const categories = await getActiveCategoriesWithCounts();
  return NextResponse.json({ categories });
}
