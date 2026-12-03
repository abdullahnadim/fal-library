"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Save,
  ArrowLeft,
  Upload,
  Star,
  Trash2,
  ArrowUp,
  ArrowDown,
  ScanText,
  Eye,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { IMAGE_TYPE_LABELS, IMAGE_TYPE_VALUES } from "@/lib/validation";

interface CategoryOption {
  id: string;
  name: string;
}

interface ExistingImage {
  id: string;
  imageUrl: string;
  originalUrl: string | null;
  imageType: string;
  altText: string | null;
  sortOrder: number;
  isPrimary: boolean;
}

export interface FabricFormData {
  id?: string;
  slug?: string;
  referenceNumber: string;
  hangerReference: string;
  fabricName: string;
  hangerPreparingDate: string;
  style: string;
  fabricConstruction: string;
  fabricComposition: string;
  yarnCount: string;
  stitchLength: string;
  color: string;
  gsm: string;
  foundGsm: string;
  gsmText: string;
  dyeingBatchNumber: string;
  machineSpecification: string;
  machineDiameter: string;
  gauge: string;
  finishedWidth: string;
  specialFinish: string;
  remarks: string;
  description: string;
  technicalNotes: string;
  applications: string;
  availableColors: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  isFeatured: boolean;
  isDemo: boolean;
  dataSource: "MANUAL" | "PHYSICAL_HANGER_SAMPLE" | "CSV_IMPORT" | "OCR_VERIFIED";
  categoryIds: string[];
  images: ExistingImage[];
}

interface PendingUpload {
  file: File;
  previewUrl: string;
  imageType: string;
  altText: string;
  isPrimary: boolean;
}

export function AdminFabricForm({
  mode,
  categories,
  initialData,
}: {
  mode: "create" | "edit";
  categories: CategoryOption[];
  initialData?: FabricFormData;
}) {
  const router = useRouter();
  const [form, setForm] = useState<FabricFormData>(
    initialData ?? {
      referenceNumber: "",
      hangerReference: "",
      fabricName: "",
      hangerPreparingDate: "",
      style: "",
      fabricConstruction: "",
      fabricComposition: "",
      yarnCount: "",
      stitchLength: "",
      color: "",
      gsm: "",
      foundGsm: "",
      gsmText: "",
      dyeingBatchNumber: "",
      machineSpecification: "",
      machineDiameter: "",
      gauge: "",
      finishedWidth: "",
      specialFinish: "",
      remarks: "",
      description: "",
      technicalNotes: "",
      applications: "",
      availableColors: "",
      status: "DRAFT",
      isFeatured: false,
      isDemo: false,
      dataSource: "MANUAL",
      categoryIds: [],
      images: [],
    }
  );

  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [uploadImageType, setUploadImageType] = useState<string>("MAIN_SWATCH");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // OCR state
  const [ocrConfigured, setOcrConfigured] = useState<boolean | null>(null);
  const [ocrProvider, setOcrProvider] = useState<string | null>(null);
  const [ocrStatusMsg, setOcrStatusMsg] = useState("");
  const [ocrLoading, setOcrLoading] = useState(false);
  const [flaggedFields, setFlaggedFields] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch("/api/admin/ocr")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setOcrConfigured(Boolean(data.configured));
          setOcrProvider(data.provider ?? null);
        }
      })
      .catch(() => {});
  }, []);

  function updateField<K extends keyof FabricFormData>(key: K, val: FabricFormData[K]) {
    setForm((prev) => ({ ...prev, [key]: val }));
  }

  function toggleCategory(catId: string) {
    setForm((prev) => {
      const exists = prev.categoryIds.includes(catId);
      return {
        ...prev,
        categoryIds: exists
          ? prev.categoryIds.filter((id) => id !== catId)
          : [...prev.categoryIds, catId],
      };
    });
  }

  async function handleOcrScan(file: File) {
    setOcrLoading(true);
    setOcrStatusMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/ocr", { method: "POST", body: fd });
      const data = await res.json();
      setOcrStatusMsg(data.message || "");

      // Always retain the uploaded label photo in the fabric gallery queue/uploads
      if (mode === "edit" && form.id) {
        const upFd = new FormData();
        upFd.append("file", file);
        upFd.append("imageType", "LABEL");
        upFd.append("altText", `Hanger Label Photo (${form.referenceNumber || "Draft"})`);
        const upRes = await fetch(`/api/admin/fabrics/${form.id}/images`, {
          method: "POST",
          body: upFd,
        });
        if (upRes.ok) {
          const upJson = await upRes.json();
          setForm((prev) => ({ ...prev, images: [...prev.images, ...upJson.images] }));
        }
      } else {
        setPendingUploads((prev) => [
          ...prev,
          {
            file,
            previewUrl: URL.createObjectURL(file),
            imageType: "LABEL",
            altText: "Physical hanger label reference photograph",
            isPrimary: prev.length === 0,
          },
        ]);
      }

      if (data.configured && data.fields) {
        const nextFlags: Record<string, boolean> = {};
        const mapField = (key: keyof FabricFormData, ocrKey: string) => {
          const entry = data.fields[ocrKey];
          if (entry?.value) {
            setForm((prev) => ({ ...prev, [key]: entry.value }));
          }
          if (entry?.needsVerification) {
            nextFlags[key] = true;
          }
        };
        mapField("referenceNumber", "referenceNumber");
        mapField("hangerPreparingDate", "hangerPreparingDate");
        mapField("style", "style");
        mapField("fabricConstruction", "fabricConstruction");
        mapField("fabricComposition", "fabricComposition");
        mapField("yarnCount", "yarnCount");
        mapField("stitchLength", "stitchLength");
        mapField("color", "color");
        mapField("gsmText", "gsmText");
        mapField("dyeingBatchNumber", "dyeingBatchNumber");
        mapField("machineSpecification", "machineSpecification");
        mapField("machineDiameter", "machineDiameter");
        mapField("gauge", "gauge");
        mapField("finishedWidth", "finishedWidth");
        mapField("specialFinish", "specialFinish");
        mapField("remarks", "remarks");
        setForm((prev) => ({
          ...prev,
          status: "DRAFT",
          dataSource: "OCR_VERIFIED",
        }));
        setFlaggedFields(nextFlags);
      }
    } catch {
      setOcrStatusMsg("OCR request failed. Please enter specifications manually.");
    } finally {
      setOcrLoading(false);
    }
  }

  async function handleFileSelect(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError("");

    if (mode === "edit" && form.id) {
      setUploading(true);
      try {
        const fd = new FormData();
        Array.from(files).forEach((f) => fd.append("files", f));
        fd.append("imageType", uploadImageType);
        const res = await fetch(`/api/admin/fabrics/${form.id}/images`, {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Image upload failed.");
          return;
        }
        setForm((prev) => ({ ...prev, images: [...prev.images, ...data.images] }));
      } finally {
        setUploading(false);
      }
    } else {
      const added: PendingUpload[] = Array.from(files).map((file, idx) => ({
        file,
        previewUrl: URL.createObjectURL(file),
        imageType: uploadImageType,
        altText: "",
        isPrimary: form.images.length === 0 && pendingUploads.length === 0 && idx === 0,
      }));
      setPendingUploads((prev) => [...prev, ...added]);
    }
  }

  async function handleSetPrimary(imageId: string) {
    if (!form.id) return;
    const res = await fetch(`/api/admin/fabrics/${form.id}/images`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ setPrimaryImageId: imageId }),
    });
    if (res.ok) {
      const data = await res.json();
      setForm((prev) => ({ ...prev, images: data.images }));
    }
  }

  async function handleImageTypeChange(imageId: string, imageType: string) {
    if (!form.id) return;
    const res = await fetch(`/api/admin/fabrics/${form.id}/images`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageId, imageType }),
    });
    if (res.ok) {
      const data = await res.json();
      setForm((prev) => ({ ...prev, images: data.images }));
    }
  }

  async function handleReorderImage(idx: number, direction: -1 | 1) {
    if (!form.id) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= form.images.length) return;
    const reordered = [...form.images];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);

    setForm((prev) => ({ ...prev, images: reordered }));
    await fetch(`/api/admin/fabrics/${form.id}/images`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: reordered.map((i) => i.id) }),
    });
  }

  async function handleDeleteExistingImage(imageId: string) {
    if (!form.id) return;
    const res = await fetch(
      `/api/admin/fabrics/${form.id}/images?imageId=${encodeURIComponent(imageId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setForm((prev) => ({
        ...prev,
        images: prev.images.filter((i) => i.id !== imageId),
      }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setSaving(true);

    try {
      const payload = {
        referenceNumber: form.referenceNumber,
        hangerReference: form.hangerReference || null,
        fabricName: form.fabricName,
        hangerPreparingDate: form.hangerPreparingDate || null,
        style: form.style || null,
        fabricConstruction: form.fabricConstruction || null,
        fabricComposition: form.fabricComposition || null,
        yarnCount: form.yarnCount || null,
        stitchLength: form.stitchLength || null,
        color: form.color || null,
        gsm: form.gsm ? Number(form.gsm) : null,
        foundGsm: form.foundGsm ? Number(form.foundGsm) : null,
        gsmText: form.gsmText || null,
        dyeingBatchNumber: form.dyeingBatchNumber || null,
        machineSpecification: form.machineSpecification || null,
        machineDiameter: form.machineDiameter || null,
        gauge: form.gauge || null,
        finishedWidth: form.finishedWidth || null,
        specialFinish: form.specialFinish || null,
        remarks: form.remarks || null,
        description: form.description || null,
        technicalNotes: form.technicalNotes || null,
        applications: form.applications || null,
        availableColors: form.availableColors || null,
        status: form.status,
        isFeatured: form.isFeatured,
        isDemo: form.isDemo,
        dataSource: form.dataSource,
        categoryIds: form.categoryIds,
      };

      const url =
        mode === "create" ? "/api/admin/fabrics" : `/api/admin/fabrics/${form.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save fabric record.");
        return;
      }

      const savedId = data.fabric.id;

      // Upload queued images if created new
      if (mode === "create" && pendingUploads.length > 0) {
        for (const item of pendingUploads) {
          const fd = new FormData();
          fd.append("file", item.file);
          fd.append("imageType", item.imageType);
          fd.append("altText", item.altText);
          fd.append("isPrimary", item.isPrimary ? "true" : "false");
          await fetch(`/api/admin/fabrics/${savedId}/images`, {
            method: "POST",
            body: fd,
          });
        }
      }

      if (mode === "create") {
        router.push(`/admin/fabrics/${savedId}/edit?created=1`);
        router.refresh();
      } else {
        setSuccessMsg("Fabric record updated successfully.");
        router.refresh();
      }
    } catch {
      setError("Network error while saving fabric.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass = (field?: string) =>
    `h-9 w-full rounded border px-3 text-xs focus:border-[#17234B] focus:outline-none ${
      field && flaggedFields[field]
        ? "border-amber-400 bg-amber-50"
        : "border-[#E5E7EB] bg-white"
    }`;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/fabrics"
            className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#343A40] hover:bg-gray-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </Link>
          <div>
            <h1 className="text-xl font-bold text-[#17234B]">
              {mode === "create"
                ? "Add New Fabric Record"
                : `Edit Fabric: ${form.referenceNumber}`}
            </h1>
            <p className="text-xs text-gray-500">
              Preserve exact hanger label units and specifications. Only Reference Number and
              Fabric Name are mandatory.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {mode === "edit" && form.slug && (
            <Link
              href={`/library/fabric/${encodeURIComponent(form.slug)}?preview=1`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-[#343A40] hover:bg-gray-50"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Preview Detail</span>
            </Link>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded bg-[#17234B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#202B55] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "Saving..." : "Save Fabric Record"}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="flex items-center gap-2 rounded border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Integration-Ready AI Hanger Label Extraction Box */}
      <section className="rounded-md border border-[#E5E7EB] bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ScanText className="h-4 w-4 text-[#17234B]" />
              <h2 className="text-sm font-bold text-[#17234B]">
                Hanger Label Assist (Optional OCR Hook)
              </h2>
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                  ocrConfigured
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {ocrConfigured ? `Connected (${ocrProvider})` : "Manual Mode (OCR Unconfigured)"}
              </span>
            </div>
            <p className="text-xs text-gray-500">
              Upload a physical hanger label photograph. If an OCR provider is configured, fields
              populate as unverified drafts for human review; otherwise the photo is attached as a
              Label reference for manual transcription.
            </p>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#17234B] bg-white px-3 py-1.5 text-xs font-semibold text-[#17234B] hover:bg-[#F4F5F7]">
            <Upload className="h-3.5 w-3.5" />
            <span>{ocrLoading ? "Processing..." : "Upload Label Photo"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              disabled={ocrLoading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleOcrScan(file);
                e.target.value = "";
              }}
            />
          </label>
        </div>

        {ocrStatusMsg && (
          <div className="mt-3 flex items-start gap-2 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>{ocrStatusMsg}</span>
          </div>
        )}
      </section>

      {/* Section 1: Basic Information */}
      <section className="rounded-md border border-[#E5E7EB] bg-white p-5">
        <h2 className="mb-4 border-b border-[#E5E7EB] pb-2 text-xs font-bold uppercase tracking-wider text-[#17234B]">
          1. Basic Information
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Reference Number *
            </label>
            <input
              type="text"
              required
              value={form.referenceNumber}
              onChange={(e) => updateField("referenceNumber", e.target.value)}
              placeholder="e.g. TIL-6345"
              className={inputClass("referenceNumber")}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Fabric Name / Title *
            </label>
            <input
              type="text"
              required
              value={form.fabricName}
              onChange={(e) => updateField("fabricName", e.target.value)}
              placeholder="e.g. Design Waffle (CVC 53/47)"
              className={inputClass("fabricName")}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Hanger Reference
            </label>
            <input
              type="text"
              value={form.hangerReference}
              onChange={(e) => updateField("hangerReference", e.target.value)}
              placeholder="If distinct from Ref No."
              className={inputClass()}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Hanger Preparing Date
            </label>
            <input
              type="text"
              value={form.hangerPreparingDate}
              onChange={(e) => updateField("hangerPreparingDate", e.target.value)}
              placeholder="e.g. 30-Dec-24"
              className={inputClass("hangerPreparingDate")}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Style Reference
            </label>
            <input
              type="text"
              value={form.style}
              onChange={(e) => updateField("style", e.target.value)}
              placeholder="e.g. SH/TOLDI-225"
              className={inputClass("style")}
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="mb-2 block text-xs font-semibold text-gray-700">
            Categories (select one or multiple)
          </label>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const checked = form.categoryIds.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  className={`rounded border px-3 py-1.5 text-xs font-medium transition ${
                    checked
                      ? "border-[#17234B] bg-[#17234B] text-white"
                      : "border-[#E5E7EB] bg-[#F4F5F7] text-[#343A40] hover:bg-gray-200"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 2 & 3: Construction + Composition & Yarn */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-md border border-[#E5E7EB] bg-white p-5">
          <h2 className="mb-4 border-b border-[#E5E7EB] pb-2 text-xs font-bold uppercase tracking-wider text-[#17234B]">
            2. Fabric Construction
          </h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Fabric Construction
            </label>
            <input
              type="text"
              value={form.fabricConstruction}
              onChange={(e) => updateField("fabricConstruction", e.target.value)}
              placeholder="e.g. Design Waffle, Single Jersey, 3-Thread Fleece"
              className={inputClass("fabricConstruction")}
            />
          </div>
        </section>

        <section className="rounded-md border border-[#E5E7EB] bg-white p-5">
          <h2 className="mb-4 border-b border-[#E5E7EB] pb-2 text-xs font-bold uppercase tracking-wider text-[#17234B]">
            3. Composition &amp; Yarn
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Fabric Composition
              </label>
              <input
                type="text"
                value={form.fabricComposition}
                onChange={(e) => updateField("fabricComposition", e.target.value)}
                placeholder="e.g. 53% Cotton & 47% Polyester"
                className={inputClass("fabricComposition")}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Yarn Count
              </label>
              <input
                type="text"
                value={form.yarnCount}
                onChange={(e) => updateField("yarnCount", e.target.value)}
                placeholder="e.g. 26/1 Cb 100% Cotton & 100D/96F Polyester"
                className={inputClass("yarnCount")}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Section 4: Technical Specifications */}
      <section className="rounded-md border border-[#E5E7EB] bg-white p-5">
        <h2 className="mb-4 border-b border-[#E5E7EB] pb-2 text-xs font-bold uppercase tracking-wider text-[#17234B]">
          4. Technical Specifications
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Stitch Length (SL)
            </label>
            <input
              type="text"
              value={form.stitchLength}
              onChange={(e) => updateField("stitchLength", e.target.value)}
              placeholder="e.g. 2.90mm & 2.30mm"
              className={inputClass("stitchLength")}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Dyeing Batch Number
            </label>
            <input
              type="text"
              value={form.dyeingBatchNumber}
              onChange={(e) => updateField("dyeingBatchNumber", e.target.value)}
              placeholder="e.g. R-27157"
              className={inputClass("dyeingBatchNumber")}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Finished Width
            </label>
            <input
              type="text"
              value={form.finishedWidth}
              onChange={(e) => updateField("finishedWidth", e.target.value)}
              placeholder='e.g. 54" OP'
              className={inputClass("finishedWidth")}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Special Finish
            </label>
            <input
              type="text"
              value={form.specialFinish}
              onChange={(e) => updateField("specialFinish", e.target.value)}
              placeholder="e.g. Enzyme, Peach, or 0"
              className={inputClass("specialFinish")}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Remarks
            </label>
            <input
              type="text"
              value={form.remarks}
              onChange={(e) => updateField("remarks", e.target.value)}
              placeholder="Recorded hanger remarks"
              className={inputClass("remarks")}
            />
          </div>
        </div>
      </section>

      {/* Section 5 & 6: Color & GSM + Machine Specifications */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-md border border-[#E5E7EB] bg-white p-5">
          <h2 className="mb-4 border-b border-[#E5E7EB] pb-2 text-xs font-bold uppercase tracking-wider text-[#17234B]">
            5. Color &amp; GSM
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">Color</label>
              <input
                type="text"
                value={form.color}
                onChange={(e) => updateField("color", e.target.value)}
                placeholder="e.g. Green"
                className={inputClass("color")}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Original GSM Label Text
              </label>
              <input
                type="text"
                value={form.gsmText}
                onChange={(e) => updateField("gsmText", e.target.value)}
                placeholder="e.g. 200 (Found: 206)"
                className={inputClass("gsmText")}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Nominal GSM (Numeric for Filter)
              </label>
              <input
                type="number"
                value={form.gsm}
                onChange={(e) => updateField("gsm", e.target.value)}
                placeholder="e.g. 200"
                className={inputClass()}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Found GSM (Numeric)
              </label>
              <input
                type="number"
                value={form.foundGsm}
                onChange={(e) => updateField("foundGsm", e.target.value)}
                placeholder="e.g. 206"
                className={inputClass()}
              />
            </div>
          </div>
        </section>

        <section className="rounded-md border border-[#E5E7EB] bg-white p-5">
          <h2 className="mb-4 border-b border-[#E5E7EB] pb-2 text-xs font-bold uppercase tracking-wider text-[#17234B]">
            6. Machine Specifications
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                M/C Specification (Full Text)
              </label>
              <input
                type="text"
                value={form.machineSpecification}
                onChange={(e) => updateField("machineSpecification", e.target.value)}
                placeholder="e.g. Dia 32, Gauge 18"
                className={inputClass("machineSpecification")}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Diameter
              </label>
              <input
                type="text"
                value={form.machineDiameter}
                onChange={(e) => updateField("machineDiameter", e.target.value)}
                placeholder="e.g. 32"
                className={inputClass("machineDiameter")}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">Gauge</label>
              <input
                type="text"
                value={form.gauge}
                onChange={(e) => updateField("gauge", e.target.value)}
                placeholder="e.g. 18"
                className={inputClass("gauge")}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Section 7: Additional Information */}
      <section className="rounded-md border border-[#E5E7EB] bg-white p-5">
        <h2 className="mb-4 border-b border-[#E5E7EB] pb-2 text-xs font-bold uppercase tracking-wider text-[#17234B]">
          7. Additional Information (Optional)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Fabric Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              className="w-full rounded border border-[#E5E7EB] p-2.5 text-xs focus:border-[#17234B] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Technical Notes
            </label>
            <textarea
              rows={3}
              value={form.technicalNotes}
              onChange={(e) => updateField("technicalNotes", e.target.value)}
              className="w-full rounded border border-[#E5E7EB] p-2.5 text-xs focus:border-[#17234B] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Applications
            </label>
            <input
              type="text"
              value={form.applications}
              onChange={(e) => updateField("applications", e.target.value)}
              placeholder="e.g. Polo shirts, Casual tops"
              className={inputClass()}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Available Colors
            </label>
            <input
              type="text"
              value={form.availableColors}
              onChange={(e) => updateField("availableColors", e.target.value)}
              placeholder="e.g. Custom dyeing per buyer Pantone"
              className={inputClass()}
            />
          </div>
        </div>
      </section>

      {/* Section 8: Fabric Photography */}
      <section className="rounded-md border border-[#E5E7EB] bg-white p-5">
        <h2 className="mb-4 border-b border-[#E5E7EB] pb-2 text-xs font-bold uppercase tracking-wider text-[#17234B]">
          8. Fabric Photography
        </h2>

        <div className="mb-4 flex flex-wrap items-center gap-3 rounded border border-dashed border-[#17234B]/40 bg-[#F4F5F7] p-4">
          <select
            value={uploadImageType}
            onChange={(e) => setUploadImageType(e.target.value)}
            className="h-9 rounded border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium"
          >
            {IMAGE_TYPE_VALUES.map((t) => (
              <option key={t} value={t}>
                {IMAGE_TYPE_LABELS[t]}
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#17234B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#202B55]">
            <Upload className="h-4 w-4" />
            <span>{uploading ? "Uploading & Optimizing..." : "Upload Fabric Images"}</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                handleFileSelect(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
          <span className="text-[11px] text-gray-500">
            JPG, JPEG, PNG, WebP (up to 15MB). Original is archived and display WebP is optimized
            without altering colors.
          </span>
        </div>

        {/* Existing Images (Edit Mode) */}
        {form.images.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {form.images.map((img, idx) => (
              <div
                key={img.id}
                className={`overflow-hidden rounded border bg-white ${
                  img.isPrimary ? "border-[#17234B] ring-2 ring-[#17234B]/20" : "border-[#E5E7EB]"
                }`}
              >
                <div className="relative aspect-[4/3] border-b border-[#E5E7EB] bg-[#F8F9FA]">
                  <img
                    src={img.imageUrl}
                    alt={img.altText || form.fabricName}
                    className="h-full w-full object-contain p-1"
                  />
                  {img.isPrimary && (
                    <span className="absolute left-2 top-2 rounded bg-[#17234B] px-2 py-0.5 text-[10px] font-semibold text-white">
                      PRIMARY
                    </span>
                  )}
                </div>
                <div className="space-y-2 p-2.5 text-xs">
                  <select
                    value={img.imageType}
                    onChange={(e) => handleImageTypeChange(img.id, e.target.value)}
                    className="h-8 w-full rounded border border-[#E5E7EB] bg-white px-2 text-[11px]"
                  >
                    {IMAGE_TYPE_VALUES.map((t) => (
                      <option key={t} value={t}>
                        {IMAGE_TYPE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(img.id)}
                      disabled={img.isPrimary}
                      className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] px-2 py-1 text-[11px] font-medium hover:bg-[#F4F5F7] disabled:opacity-40"
                    >
                      <Star className="h-3 w-3" />
                      <span>Set Primary</span>
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleReorderImage(idx, -1)}
                        className="rounded border border-[#E5E7EB] p-1 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === form.images.length - 1}
                        onClick={() => handleReorderImage(idx, 1)}
                        className="rounded border border-[#E5E7EB] p-1 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExistingImage(img.id)}
                        className="rounded border border-[#E5E7EB] p-1 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pending Uploads (Create Mode) */}
        {pendingUploads.length > 0 && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {pendingUploads.map((item, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded border border-[#E5E7EB] bg-white"
              >
                <div className="relative aspect-[4/3] border-b border-[#E5E7EB] bg-[#F8F9FA]">
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="h-full w-full object-contain p-1"
                  />
                  {item.isPrimary && (
                    <span className="absolute left-2 top-2 rounded bg-[#17234B] px-2 py-0.5 text-[10px] font-semibold text-white">
                      PRIMARY
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between p-2.5 text-[11px]">
                  <span className="truncate font-medium">
                    {IMAGE_TYPE_LABELS[item.imageType] || item.imageType}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingUploads((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 9: Publishing Settings */}
      <section className="rounded-md border border-[#E5E7EB] bg-white p-5">
        <h2 className="mb-4 border-b border-[#E5E7EB] pb-2 text-xs font-bold uppercase tracking-wider text-[#17234B]">
          9. Publishing Settings
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Publication Status
            </label>
            <select
              value={form.status}
              onChange={(e) =>
                updateField(
                  "status",
                  e.target.value as "DRAFT" | "PUBLISHED" | "ARCHIVED"
                )
              }
              className="h-9 w-full rounded border border-[#E5E7EB] bg-white px-3 text-xs font-semibold"
            >
              <option value="DRAFT">DRAFT (Hidden from Buyers)</option>
              <option value="PUBLISHED">PUBLISHED (Visible in Library)</option>
              <option value="ARCHIVED">ARCHIVED (Hidden from Buyers)</option>
            </select>
          </div>

          <label className="flex items-center gap-2.5 rounded border border-[#E5E7EB] bg-[#F4F5F7] px-3 py-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => updateField("isFeatured", e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-[#17234B]"
            />
            <span>Feature at top of catalog</span>
          </label>

          <label className="flex items-center gap-2.5 rounded border border-[#E5E7EB] bg-[#F4F5F7] px-3 py-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={form.isDemo}
              onChange={(e) => updateField("isDemo", e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-[#17234B]"
            />
            <span>Mark as Demo / Sample Record</span>
          </label>
        </div>
      </section>
    </form>
  );
}
