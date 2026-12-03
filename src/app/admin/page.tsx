import Link from "next/link";
import {
  Layers,
  CheckCircle2,
  FileEdit,
  Tags,
  PlusCircle,
  FileSpreadsheet,
  Lock,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getAppSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [
    totalFabrics,
    publishedFabrics,
    draftFabrics,
    archivedFabrics,
    totalCategories,
    recentlyAdded,
    recentlyUpdated,
    settings,
  ] = await Promise.all([
    prisma.fabric.count(),
    prisma.fabric.count({ where: { status: "PUBLISHED", isPublished: true } }),
    prisma.fabric.count({ where: { status: "DRAFT" } }),
    prisma.fabric.count({ where: { status: "ARCHIVED" } }),
    prisma.category.count(),
    prisma.fabric.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        referenceNumber: true,
        fabricName: true,
        status: true,
        isDemo: true,
        createdAt: true,
      },
    }),
    prisma.fabric.findMany({
      take: 5,
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        referenceNumber: true,
        fabricName: true,
        status: true,
        isDemo: true,
        updatedAt: true,
      },
    }),
    getAppSettings(),
  ]);

  const stats = [
    { label: "Total Fabrics", value: totalFabrics, icon: Layers, accent: "text-[#17234B]" },
    {
      label: "Published Fabrics",
      value: publishedFabrics,
      icon: CheckCircle2,
      accent: "text-emerald-700",
    },
    { label: "Draft Fabrics", value: draftFabrics, icon: FileEdit, accent: "text-amber-700" },
    { label: "Total Categories", value: totalCategories, icon: Tags, accent: "text-[#17234B]" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#17234B] sm:text-2xl">
            Digital Fabric Library — Admin Dashboard
          </h1>
          <p className="mt-1 text-xs text-gray-500">
            Manage physical hanger records, technical specifications, categories, and buyer access.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/import"
            className="inline-flex items-center gap-1.5 rounded border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-semibold text-[#343A40] hover:bg-gray-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-[#17234B]" />
            <span>Bulk Import</span>
          </Link>
          <Link
            href="/admin/fabrics/new"
            className="inline-flex items-center gap-1.5 rounded bg-[#17234B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#202B55]"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Add Fabric Record</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-md border border-[#E5E7EB] bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {stat.label}
                </p>
                <Icon className={`h-5 w-5 ${stat.accent}`} />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-[#17234B]">{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* System Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E5E7EB] bg-white px-5 py-3.5 text-xs">
        <div className="flex items-center gap-2.5">
          <Lock className="h-4 w-4 text-[#17234B]" />
          <span>
            Client Access Mode:{" "}
            <strong className="text-[#17234B]">{settings.accessMode}</strong> • Archived
            Records: <strong>{archivedFabrics}</strong> • PDF Export:{" "}
            <strong>{settings.enablePdfExport ? "Enabled" : "Disabled"}</strong>
          </span>
        </div>
        <Link href="/admin/settings" className="font-semibold text-[#17234B] hover:underline">
          Configure Access →
        </Link>
      </div>

      {/* Recently Added & Recently Updated */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-md border border-[#E5E7EB] bg-white">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-3">
            <h2 className="text-sm font-bold text-[#17234B]">Recently Added Fabrics</h2>
            <Link href="/admin/fabrics" className="text-xs font-medium text-[#17234B] hover:underline">
              View All
            </Link>
          </div>
          <div className="divide-y divide-[#E5E7EB] text-xs">
            {recentlyAdded.map((item) => (
              <Link
                key={item.id}
                href={`/admin/fabrics/${item.id}/edit`}
                className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#FAFAFB]"
              >
                <div className="min-w-0">
                  <p className="font-mono font-bold text-[#17234B]">{item.referenceNumber}</p>
                  <p className="truncate text-gray-600">{item.fabricName}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {item.isDemo && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                      DEMO
                    </span>
                  )}
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                      item.status === "PUBLISHED"
                        ? "bg-emerald-100 text-emerald-800"
                        : item.status === "DRAFT"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-gray-200 text-gray-700"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-md border border-[#E5E7EB] bg-white">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-3">
            <h2 className="text-sm font-bold text-[#17234B]">Recently Updated Fabrics</h2>
            <Link href="/admin/fabrics" className="text-xs font-medium text-[#17234B] hover:underline">
              Manage Catalog
            </Link>
          </div>
          <div className="divide-y divide-[#E5E7EB] text-xs">
            {recentlyUpdated.map((item) => (
              <Link
                key={item.id}
                href={`/admin/fabrics/${item.id}/edit`}
                className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#FAFAFB]"
              >
                <div className="min-w-0">
                  <p className="font-mono font-bold text-[#17234B]">{item.referenceNumber}</p>
                  <p className="truncate text-gray-600">{item.fabricName}</p>
                </div>
                <span className="shrink-0 text-[11px] text-gray-500">
                  {new Date(item.updatedAt).toLocaleDateString()}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
