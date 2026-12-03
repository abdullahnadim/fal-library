"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  X,
  Printer,
  FileDown,
  Layers,
  Info,
  Edit3,
} from "lucide-react";
import type { PublicSettings } from "@/lib/settings";
import type { SessionPayload } from "@/lib/auth";
import type { CatalogFabricItem } from "@/lib/catalog";
import { IMAGE_TYPE_LABELS } from "@/lib/validation";
import { LibraryHeader } from "./LibraryHeader";

interface NavFabricLink {
  id: string;
  slug: string;
  referenceNumber: string;
  fabricName: string;
}

interface FabricDetailClientProps {
  settings: PublicSettings;
  user: SessionPayload | null;
  fabric: CatalogFabricItem & { status: string; isPublished: boolean };
  prevFabric: NavFabricLink | null;
  nextFabric: NavFabricLink | null;
  relatedFabrics: CatalogFabricItem[];
}

export function FabricDetailClient({
  settings,
  user,
  fabric,
  prevFabric,
  nextFabric,
  relatedFabrics,
}: FabricDetailClientProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  const images = fabric.images;
  const activeImage = images[activeIndex] ?? images[0];

  const handleNextImage = useCallback(() => {
    if (images.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % images.length);
    setZoomed(false);
  }, [images.length]);

  const handlePrevImage = useCallback(() => {
    if (images.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
    setZoomed(false);
  }, [images.length]);

  useEffect(() => {
    if (!lightboxOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLightboxOpen(false);
        setZoomed(false);
      } else if (e.key === "ArrowRight") {
        handleNextImage();
      } else if (e.key === "ArrowLeft") {
        handlePrevImage();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, handleNextImage, handlePrevImage]);

  const specRows: { label: string; value: string }[] = [
    { label: "Reference Number", value: fabric.referenceNumber },
    { label: "Hanger Reference", value: fabric.hangerReference ?? "" },
    { label: "Hanger Preparing Date", value: fabric.hangerPreparingDate ?? "" },
    { label: "Style", value: fabric.style ?? "" },
    { label: "Fabric Construction", value: fabric.fabricConstruction ?? "" },
    { label: "Fabric Composition", value: fabric.fabricComposition ?? "" },
    { label: "Yarn Count", value: fabric.yarnCount ?? "" },
    { label: "Stitch Length (SL)", value: fabric.stitchLength ?? "" },
    { label: "Color", value: fabric.color ?? "" },
    {
      label: "GSM",
      value: fabric.gsmText || (fabric.gsm ? `${fabric.gsm}` : ""),
    },
    { label: "Dyeing Batch Number", value: fabric.dyeingBatchNumber ?? "" },
    { label: "Machine Specification", value: fabric.machineSpecification ?? "" },
    { label: "Diameter", value: fabric.machineDiameter ?? "" },
    { label: "Gauge", value: fabric.gauge ?? "" },
    { label: "Finished Width", value: fabric.finishedWidth ?? "" },
    { label: "Special Finish", value: fabric.specialFinish ?? "" },
    { label: "Remarks", value: fabric.remarks ?? "" },
  ].filter((r) => r.value.trim() !== "");

  const hasAdditionalInfo = Boolean(
    fabric.description ||
      fabric.technicalNotes ||
      fabric.applications ||
      fabric.availableColors
  );

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#343A40]">
      <LibraryHeader settings={settings} user={user} />

      {/* Print-Only Corporate Header */}
      <div className="hidden border-b-2 border-[#17234B] bg-white px-6 py-4 print-only">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/brand/fal-logo.png" alt="FAL Logo" className="h-12 w-12 object-contain" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                {settings.companyName}
              </p>
              <p className="text-base font-bold text-[#17234B]">
                {settings.divisionName} — Digital Fabric Specification Sheet
              </p>
            </div>
          </div>
          <div className="text-right text-xs text-gray-600">
            <p className="font-mono font-bold text-[#17234B]">{fabric.referenceNumber}</p>
            <p>{settings.companyWebsite}</p>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        {/* Top Breadcrumb & Actions Bar */}
        <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E5E7EB] bg-white px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/library"
              className="inline-flex items-center gap-1.5 rounded border border-[#E5E7EB] bg-[#F4F5F7] px-3 py-1.5 text-xs font-semibold text-[#17234B] hover:bg-gray-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Library</span>
            </Link>

            {prevFabric && (
              <Link
                href={`/library/fabric/${encodeURIComponent(prevFabric.slug)}`}
                className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#343A40] hover:bg-[#F4F5F7]"
                title={`Previous: ${prevFabric.referenceNumber}`}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Previous</span>
              </Link>
            )}

            {nextFabric && (
              <Link
                href={`/library/fabric/${encodeURIComponent(nextFabric.slug)}`}
                className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#343A40] hover:bg-[#F4F5F7]"
                title={`Next: ${nextFabric.referenceNumber}`}
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user?.role === "ADMIN" && (
              <Link
                href={`/admin/fabrics/${fabric.id}/edit`}
                className="inline-flex items-center gap-1.5 rounded border border-[#17234B] bg-white px-3 py-1.5 text-xs font-semibold text-[#17234B] hover:bg-[#F4F5F7]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit in Admin</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#343A40] hover:bg-[#F4F5F7]"
            >
              <Printer className="h-3.5 w-3.5 text-[#17234B]" />
              <span>Print Spec</span>
            </button>

            {settings.enablePdfExport && (
              <a
                href={`/api/fabrics/${encodeURIComponent(fabric.slug)}/pdf`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded bg-[#17234B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#202B55]"
              >
                <FileDown className="h-3.5 w-3.5" />
                <span>Download Spec PDF</span>
              </a>
            )}
          </div>
        </div>

        {/* Status / Demo Notices */}
        {!fabric.isPublished && (
          <div className="mb-4 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800">
            <Info className="h-4 w-4 shrink-0" />
            <span>
              Admin Preview Mode: This fabric has status <strong>{fabric.status}</strong> and is
              hidden from buyers.
            </span>
          </div>
        )}

        {fabric.isDemo && (
          <div className="mb-4 flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900">
            <Info className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              {fabric.dataSource === "PHYSICAL_HANGER_SAMPLE"
                ? "Reference Sample Record: Digitized from the supplied NTG physical fabric hanger photograph (TIL-6345)."
                : "Demonstration Record: Created for catalog testing and layout verification — replace with verified NTG swatch inventory."}
            </span>
          </div>
        )}

        {/* Prominent Identification Header */}
        <section className="mb-6 rounded-md border border-[#E5E7EB] bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-[#17234B] px-2.5 py-1 font-mono text-xs font-bold text-white">
                  {fabric.referenceNumber}
                </span>
                {fabric.categories.map((c) => (
                  <Link
                    key={c.category.id}
                    href={`/library?category=${encodeURIComponent(c.category.slug)}`}
                    className="rounded border border-[#E5E7EB] bg-[#F4F5F7] px-2.5 py-1 text-xs font-semibold text-[#17234B] hover:bg-gray-200"
                  >
                    {c.category.name}
                  </Link>
                ))}
              </div>
              <h2 className="text-xl font-bold text-[#17234B] sm:text-2xl">
                {fabric.fabricName}
              </h2>
            </div>

            <div className="flex flex-wrap gap-3 text-xs">
              {fabric.fabricComposition && (
                <div className="rounded border border-[#E5E7EB] bg-[#F4F5F7] px-3.5 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                    Composition
                  </p>
                  <p className="mt-0.5 font-semibold text-[#343A40]">
                    {fabric.fabricComposition}
                  </p>
                </div>
              )}
              {(fabric.gsmText || fabric.gsm) && (
                <div className="rounded border border-[#E5E7EB] bg-[#F4F5F7] px-3.5 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                    Weight (GSM)
                  </p>
                  <p className="mt-0.5 font-mono font-semibold text-[#17234B]">
                    {fabric.gsmText || fabric.gsm}
                  </p>
                </div>
              )}
              {fabric.color && (
                <div className="rounded border border-[#E5E7EB] bg-[#F4F5F7] px-3.5 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                    Color
                  </p>
                  <p className="mt-0.5 font-semibold text-[#343A40]">{fabric.color}</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Main 2-Column Photography + Specification Sheet */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: High-Resolution Gallery */}
          <section className="space-y-3 lg:col-span-6">
            <div className="overflow-hidden rounded-md border border-[#E5E7EB] bg-white p-3">
              <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded border border-[#E5E7EB] bg-[#F8F9FA]">
                {activeImage ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      className="group relative h-full w-full cursor-zoom-in focus:outline-none"
                      aria-label="Open high-resolution fabric zoom viewer"
                    >
                      <img
                        src={activeImage.imageUrl}
                        alt={activeImage.altText || fabric.fabricName}
                        className="h-full w-full object-contain"
                      />
                      <span className="no-print absolute right-3 top-3 inline-flex items-center gap-1 rounded bg-[#17234B]/85 px-2.5 py-1 text-xs font-medium text-white opacity-90 transition group-hover:opacity-100">
                        <ZoomIn className="h-3.5 w-3.5" />
                        <span>Click to Zoom</span>
                      </span>
                    </button>
                    <span className="absolute bottom-3 left-3 rounded bg-[#17234B]/85 px-2.5 py-1 text-xs font-medium text-white">
                      {IMAGE_TYPE_LABELS[activeImage.imageType] || activeImage.imageType}
                    </span>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-xs text-gray-400">
                    <Layers className="h-10 w-10" />
                    <span>No Fabric Photograph Uploaded</span>
                  </div>
                )}
              </div>

              {activeImage?.imageType === "FULL_HANGER" && (
                <p className="mt-2.5 rounded bg-[#F4F5F7] px-3 py-2 text-[11px] text-gray-600">
                  Showing full physical hanger and specification label reference image. No
                  synthetic color adjustments have been applied.
                </p>
              )}

              {/* Thumbnails */}
              {images.length > 1 && (
                <div className="no-print mt-3 flex gap-2.5 overflow-x-auto pb-1">
                  {images.map((img, idx) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`group relative h-20 w-24 shrink-0 overflow-hidden rounded border bg-[#F8F9FA] ${
                        idx === activeIndex
                          ? "border-[#17234B] ring-2 ring-[#17234B]/30"
                          : "border-[#E5E7EB] hover:border-gray-400"
                      }`}
                    >
                      <img
                        src={img.imageUrl}
                        alt={img.altText || fabric.fabricName}
                        className="h-full w-full object-contain p-0.5"
                      />
                      <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-1 py-0.5 text-[9px] text-white">
                        {IMAGE_TYPE_LABELS[img.imageType] || img.imageType}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Right: Technical Specification Table */}
          <section className="space-y-5 lg:col-span-6">
            <div className="overflow-hidden rounded-md border border-[#E5E7EB] bg-white">
              <div className="border-b border-[#E5E7EB] bg-[#17234B] px-4 py-3 text-white">
                <h3 className="text-sm font-semibold uppercase tracking-wide">
                  Technical Fabric Specifications
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {specRows.map((row) => (
                      <tr key={row.label} className="print-break-inside-avoid">
                        <th className="w-2/5 bg-[#F4F5F7] px-4 py-2.5 font-semibold text-gray-700">
                          {row.label}
                        </th>
                        <td className="px-4 py-2.5 font-medium text-[#343A40]">
                          {row.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Optional Additional Information */}
            {hasAdditionalInfo && (
              <div className="space-y-4 rounded-md border border-[#E5E7EB] bg-white p-5 text-xs sm:text-sm">
                <h3 className="border-b border-[#E5E7EB] pb-2 text-xs font-bold uppercase tracking-wider text-[#17234B]">
                  Additional Information
                </h3>
                {fabric.description && (
                  <div>
                    <p className="font-semibold text-gray-700">Fabric Description</p>
                    <p className="mt-1 whitespace-pre-line text-gray-600">
                      {fabric.description}
                    </p>
                  </div>
                )}
                {fabric.applications && (
                  <div>
                    <p className="font-semibold text-gray-700">Suggested Applications</p>
                    <p className="mt-1 whitespace-pre-line text-gray-600">
                      {fabric.applications}
                    </p>
                  </div>
                )}
                {fabric.availableColors && (
                  <div>
                    <p className="font-semibold text-gray-700">Available Colors</p>
                    <p className="mt-1 whitespace-pre-line text-gray-600">
                      {fabric.availableColors}
                    </p>
                  </div>
                )}
                {fabric.technicalNotes && (
                  <div>
                    <p className="font-semibold text-gray-700">Technical Notes</p>
                    <p className="mt-1 whitespace-pre-line text-gray-600">
                      {fabric.technicalNotes}
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Related Fabrics */}
        {relatedFabrics.length > 0 && (
          <section className="no-print mt-10">
            <h3 className="mb-4 text-base font-bold text-[#17234B]">Related Fabrics</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {relatedFabrics.map((rel) => {
                const img = rel.images[0];
                return (
                  <Link
                    key={rel.id}
                    href={`/library/fabric/${encodeURIComponent(rel.slug)}`}
                    className="group overflow-hidden rounded-md border border-[#E5E7EB] bg-white transition hover:border-[#17234B]/40 hover:shadow-md"
                  >
                    <div className="aspect-[4/3] border-b border-[#E5E7EB] bg-[#F8F9FA]">
                      {img ? (
                        <img
                          src={img.imageUrl}
                          alt={img.altText || rel.fabricName}
                          className="h-full w-full object-contain p-1.5"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-gray-300">
                          <Layers className="h-7 w-7" />
                        </div>
                      )}
                    </div>
                    <div className="p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-[#17234B]">
                          {rel.referenceNumber}
                        </span>
                        {rel.gsm && (
                          <span className="rounded bg-[#F4F5F7] px-1.5 py-0.5 font-mono text-[11px]">
                            {rel.gsm} GSM
                          </span>
                        )}
                      </div>
                      <p className="mt-1 line-clamp-1 font-semibold text-[#343A40] group-hover:text-[#17234B]">
                        {rel.fabricName}
                      </p>
                      {rel.fabricComposition && (
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-gray-500">
                          {rel.fabricComposition}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* High-Resolution Lightbox Modal */}
      {lightboxOpen && activeImage && (
        <div
          className="no-print fixed inset-0 z-50 flex flex-col bg-black/90 text-white"
          role="dialog"
          aria-modal="true"
          aria-label="Fabric photograph zoom viewer"
        >
          <div className="flex items-center justify-between border-b border-white/15 px-5 py-3">
            <div className="flex items-center gap-3 text-xs sm:text-sm">
              <span className="font-mono font-bold">{fabric.referenceNumber}</span>
              <span className="text-white/75">
                {IMAGE_TYPE_LABELS[activeImage.imageType] || activeImage.imageType}
              </span>
              {images.length > 1 && (
                <span className="text-white/60">
                  ({activeIndex + 1} / {images.length})
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="inline-flex items-center gap-1.5 rounded bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/20"
              >
                {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
                <span>{zoomed ? "Fit View" : "Zoom 2x"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  setZoomed(false);
                }}
                aria-label="Close lightbox"
                className="rounded p-1.5 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="relative flex flex-1 items-center justify-center overflow-auto p-4">
            {images.length > 1 && (
              <button
                type="button"
                onClick={handlePrevImage}
                aria-label="Previous image"
                className="absolute left-4 z-10 rounded-full bg-black/60 p-2.5 text-white hover:bg-black/80"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            <img
              src={activeImage.originalUrl || activeImage.imageUrl}
              alt={activeImage.altText || fabric.fabricName}
              onClick={() => setZoomed((z) => !z)}
              className={`transition-transform duration-200 ${
                zoomed
                  ? "max-h-none max-w-none scale-150 cursor-zoom-out"
                  : "max-h-[82vh] max-w-[90vw] cursor-zoom-in object-contain"
              }`}
            />

            {images.length > 1 && (
              <button
                type="button"
                onClick={handleNextImage}
                aria-label="Next image"
                className="absolute right-4 z-10 rounded-full bg-black/60 p-2.5 text-white hover:bg-black/80"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
