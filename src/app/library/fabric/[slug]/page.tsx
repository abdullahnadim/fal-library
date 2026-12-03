import { notFound } from "next/navigation";
import { canAccessLibrary } from "@/lib/settings";
import { getPublishedFabricDetail } from "@/lib/catalog";
import { FabricDetailClient } from "@/components/FabricDetailClient";
import { LibraryGate } from "@/components/LibraryGate";

export const dynamic = "force-dynamic";

interface FabricDetailPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function FabricDetailPage({
  params,
  searchParams,
}: FabricDetailPageProps) {
  const access = await canAccessLibrary();
  if (!access.allowed) {
    return (
      <LibraryGate
        reason={access.reason || "LOGIN_REQUIRED"}
        settings={access.settings}
      />
    );
  }

  const { slug } = await params;
  const sp = await searchParams;
  const isAdminPreview = access.user?.role === "ADMIN" && sp.preview === "1";

  const detail = await getPublishedFabricDetail(decodeURIComponent(slug), isAdminPreview);
  if (!detail) {
    notFound();
  }

  return (
    <FabricDetailClient
      settings={access.settings}
      user={access.user}
      fabric={detail.fabric}
      prevFabric={detail.prevFabric}
      nextFabric={detail.nextFabric}
      relatedFabrics={detail.relatedFabrics}
    />
  );
}
