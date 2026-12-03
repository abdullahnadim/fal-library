"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, ArrowUp, ArrowDown, Trash2, Edit2, Check, X } from "lucide-react";

interface AdminCategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  _count: { fabrics: number };
}

export function AdminCategoriesClient({
  initialCategories,
}: {
  initialCategories: AdminCategoryRow[];
}) {
  const router = useRouter();
  const [categories, setCategories] = useState(initialCategories);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          description: newDesc.trim() || null,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create category.");
        return;
      }
      setCategories((prev) => [...prev, data.category]);
      setNewName("");
      setNewDesc("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit(id: string) {
    if (!editName.trim()) return;
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          description: editDesc.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update category.");
        return;
      }
      setCategories((prev) => prev.map((c) => (c.id === id ? data.category : c)));
      setEditingId(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleActive(cat: AdminCategoryRow) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/categories/${cat.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !cat.isActive }),
      });
      const data = await res.json();
      if (res.ok) {
        setCategories((prev) => prev.map((c) => (c.id === cat.id ? data.category : c)));
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSwapOrder(index: number, direction: -1 | 1) {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= categories.length) return;
    const current = categories[index];
    const swapWith = categories[targetIdx];

    setBusy(true);
    try {
      await Promise.all([
        fetch(`/api/admin/categories/${current.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sortOrder: swapWith.sortOrder }),
        }),
        fetch(`/api/admin/categories/${swapWith.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sortOrder: current.sortOrder }),
        }),
      ]);

      const next = [...categories];
      const tempOrder = current.sortOrder;
      next[index] = { ...swapWith, sortOrder: tempOrder };
      next[targetIdx] = { ...current, sortOrder: swapWith.sortOrder };
      setCategories(next);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(cat: AdminCategoryRow) {
    if (
      !window.confirm(
        `Delete category "${cat.name}"? Fabrics linked to it will remain in the catalog.`
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/categories/${cat.id}`, { method: "DELETE" });
      if (res.ok) {
        setCategories((prev) => prev.filter((c) => c.id !== cat.id));
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#17234B]">Category Management</h1>
        <p className="mt-0.5 text-xs text-gray-500">
          Create, rename, reorder, and toggle visibility of sidebar fabric categories.
        </p>
      </div>

      {/* Add Category Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-md border border-[#E5E7EB] bg-white p-4"
      >
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#17234B]">
          Create New Category
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Category name (e.g. Modal Jersey)"
            className="h-9 rounded border border-[#E5E7EB] px-3 text-xs focus:border-[#17234B] focus:outline-none"
          />
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Optional description"
            className="h-9 rounded border border-[#E5E7EB] px-3 text-xs focus:border-[#17234B] focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded bg-[#17234B] px-4 text-xs font-semibold text-white hover:bg-[#202B55] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            <span>Add Category</span>
          </button>
        </div>
        {error && <p className="mt-2 text-xs font-medium text-red-600">{error}</p>}
      </form>

      {/* Categories Table */}
      <div className="overflow-x-auto rounded-md border border-[#E5E7EB] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E7EB] bg-[#F4F5F7] text-[11px] font-semibold uppercase tracking-wide text-gray-600">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Category Name</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Linked Fabrics</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {categories.map((cat, idx) => (
              <tr key={cat.id} className="hover:bg-[#FAFAFB]">
                <td className="px-4 py-2.5">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      disabled={busy || idx === 0}
                      onClick={() => handleSwapOrder(idx, -1)}
                      className="rounded border border-[#E5E7EB] p-1 hover:bg-[#F4F5F7] disabled:opacity-30"
                      aria-label="Move up"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={busy || idx === categories.length - 1}
                      onClick={() => handleSwapOrder(idx, 1)}
                      className="rounded border border-[#E5E7EB] p-1 hover:bg-[#F4F5F7] disabled:opacity-30"
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>
                </td>
                <td className="px-4 py-2.5">
                  {editingId === cat.id ? (
                    <div className="space-y-1.5">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="h-8 w-full rounded border border-[#17234B] px-2 text-xs"
                      />
                      <input
                        type="text"
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        placeholder="Description"
                        className="h-8 w-full rounded border border-[#E5E7EB] px-2 text-xs"
                      />
                    </div>
                  ) : (
                    <div>
                      <p className="font-semibold text-[#17234B]">{cat.name}</p>
                      {cat.description && (
                        <p className="text-[11px] text-gray-500">{cat.description}</p>
                      )}
                    </div>
                  )}
                </td>
                <td className="px-4 py-2.5 font-mono text-[11px] text-gray-500">
                  {cat.slug}
                </td>
                <td className="px-4 py-2.5 font-mono font-semibold">
                  {cat._count.fabrics}
                </td>
                <td className="px-4 py-2.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggleActive(cat)}
                    className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                      cat.isActive
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {cat.isActive ? "ACTIVE" : "HIDDEN"}
                  </button>
                </td>
                <td className="px-4 py-2.5 text-right">
                  {editingId === cat.id ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleSaveEdit(cat.id)}
                        className="rounded bg-[#17234B] p-1.5 text-white"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded border border-[#E5E7EB] p-1.5"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(cat.id);
                          setEditName(cat.name);
                          setEditDesc(cat.description || "");
                        }}
                        className="rounded border border-[#E5E7EB] p-1.5 text-[#17234B] hover:bg-[#F4F5F7]"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDelete(cat)}
                        className="rounded border border-[#E5E7EB] p-1.5 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
