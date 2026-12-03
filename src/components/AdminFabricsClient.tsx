"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  PlusCircle,
  Search,
  Edit3,
  Trash2,
  Eye,
  Star,
  Layers,
  CheckCircle2,
  Archive,
  FileEdit,
} from "lucide-react";

interface AdminFabricRow {
  id: string;
  referenceNumber: string;
  fabricName: string;
  slug: string;
  fabricComposition: string | null;
  color: string | null;
  gsm: number | null;
  gsmText: string | null;
  status: string;
  isPublished: boolean;
  isFeatured: boolean;
  isDemo: boolean;
  updatedAt: string;
  categories: { category: { id: string; name: string } }[];
  images: { id: string; imageUrl: string }[];
}

export function AdminFabricsClient({
  initialFabrics,
}: {
  initialFabrics: AdminFabricRow[];
}) {
  const router = useRouter();
  const [fabrics, setFabrics] = useState(initialFabrics);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = fabrics.filter((f) => {
    if (statusFilter !== "ALL" && f.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return [
      f.referenceNumber,
      f.fabricName,
      f.fabricComposition,
      f.color,
      f.gsmText,
      f.categories.map((c) => c.category.name).join(" "),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  async function handleQuickStatus(id: string, status: "DRAFT" | "PUBLISHED" | "ARCHIVED") {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/fabrics/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quickUpdate: true, status }),
      });
      if (res.ok) {
        setFabrics((prev) =>
          prev.map((item) =>
            item.id === id
              ? { ...item, status, isPublished: status === "PUBLISHED" }
              : item
          )
        );
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleFeatured(id: string, current: boolean) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/fabrics/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quickUpdate: true, isFeatured: !current }),
      });
      if (res.ok) {
        setFabrics((prev) =>
          prev.map((item) => (item.id === id ? { ...item, isFeatured: !current } : item))
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string, refNo: string) {
    if (!window.confirm(`Delete fabric "${refNo}" permanently? This cannot be undone.`)) {
      return;
    }
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/fabrics/${id}`, { method: "DELETE" });
      if (res.ok) {
        setFabrics((prev) => prev.filter((item) => item.id !== id));
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#17234B]">Fabric Management</h1>
          <p className="mt-0.5 text-xs text-gray-500">
            Create, edit, publish, archive, and preview digital fabric hanger records.
          </p>
        </div>

        <Link
          href="/admin/fabrics/new"
          className="inline-flex items-center gap-1.5 rounded bg-[#17234B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#202B55]"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Add New Fabric</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E5E7EB] bg-white p-3.5">
        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "PUBLISHED", "DRAFT", "ARCHIVED"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? "bg-[#17234B] text-white"
                  : "bg-[#F4F5F7] text-[#343A40] hover:bg-gray-200"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by Ref No, name, color..."
            className="h-9 w-full rounded border border-[#E5E7EB] pl-8 pr-3 text-xs focus:border-[#17234B] focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-md border border-[#E5E7EB] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E7EB] bg-[#F4F5F7] text-[11px] font-semibold uppercase tracking-wide text-gray-600">
            <tr>
              <th className="px-3.5 py-3">Image</th>
              <th className="px-3.5 py-3">Ref No.</th>
              <th className="px-3.5 py-3">Fabric Name</th>
              <th className="px-3.5 py-3">Categories</th>
              <th className="px-3.5 py-3">GSM / Color</th>
              <th className="px-3.5 py-3">Status</th>
              <th className="px-3.5 py-3">Featured</th>
              <th className="px-3.5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-gray-500">
                  No fabric records match the selected filters.
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const img = item.images[0];
                return (
                  <tr key={item.id} className="hover:bg-[#FAFAFB]">
                    <td className="px-3.5 py-2.5">
                      <div className="flex h-11 w-14 items-center justify-center overflow-hidden rounded border border-[#E5E7EB] bg-[#F8F9FA]">
                        {img ? (
                          <img
                            src={img.imageUrl}
                            alt={item.fabricName}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <Layers className="h-4 w-4 text-gray-300" />
                        )}
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 font-mono font-bold text-[#17234B]">
                      {item.referenceNumber}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <p className="font-semibold text-[#343A40]">{item.fabricName}</p>
                      <p className="text-[11px] text-gray-500">
                        {item.fabricComposition || "—"}
                      </p>
                      {item.isDemo && (
                        <span className="mt-0.5 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                          DEMO RECORD
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {item.categories.length > 0 ? (
                          item.categories.map((c) => (
                            <span
                              key={c.category.id}
                              className="rounded bg-[#F4F5F7] px-1.5 py-0.5 text-[10px] font-medium text-gray-700"
                            >
                              {c.category.name}
                            </span>
                          ))
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5">
                      <span className="font-mono">
                        {item.gsmText || (item.gsm ? `${item.gsm} GSM` : "—")}
                      </span>
                      {item.color && (
                        <p className="text-[11px] text-gray-500">{item.color}</p>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[10px] font-semibold ${
                          item.status === "PUBLISHED"
                            ? "bg-emerald-100 text-emerald-800"
                            : item.status === "DRAFT"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-gray-200 text-gray-700"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleToggleFeatured(item.id, item.isFeatured)}
                        title="Toggle featured status"
                        className={`rounded p-1 ${
                          item.isFeatured
                            ? "text-amber-500 hover:bg-amber-50"
                            : "text-gray-300 hover:text-gray-500"
                        }`}
                      >
                        <Star
                          className="h-4 w-4"
                          fill={item.isFeatured ? "currentColor" : "none"}
                        />
                      </button>
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/library/fabric/${encodeURIComponent(item.slug)}?preview=1`}
                          target="_blank"
                          title="Preview client detail page"
                          className="rounded border border-[#E5E7EB] p-1.5 text-gray-600 hover:bg-[#F4F5F7]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          href={`/admin/fabrics/${item.id}/edit`}
                          title="Edit fabric"
                          className="rounded border border-[#E5E7EB] p-1.5 text-[#17234B] hover:bg-[#F4F5F7]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Link>
                        {item.status !== "PUBLISHED" ? (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleQuickStatus(item.id, "PUBLISHED")}
                            title="Publish"
                            className="rounded border border-[#E5E7EB] p-1.5 text-emerald-700 hover:bg-emerald-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleQuickStatus(item.id, "DRAFT")}
                            title="Unpublish (Move to Draft)"
                            className="rounded border border-[#E5E7EB] p-1.5 text-amber-700 hover:bg-amber-50"
                          >
                            <FileEdit className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {item.status !== "ARCHIVED" && (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleQuickStatus(item.id, "ARCHIVED")}
                            title="Archive"
                            className="rounded border border-[#E5E7EB] p-1.5 text-gray-600 hover:bg-gray-100"
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleDelete(item.id, item.referenceNumber)}
                          title="Delete permanently"
                          className="rounded border border-[#E5E7EB] p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
