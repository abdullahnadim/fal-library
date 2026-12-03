"use client";

import { useState } from "react";
import Link from "next/link";
import { X, ArrowRight, FileDown, Layers } from "lucide-react";
import type { CatalogFabricItem } from "@/lib/catalog";
import { IMAGE_TYPE_LABELS } from "@/lib/validation";

interface QuickViewModalProps {
  fabric: CatalogFabricItem | null;
  enablePdfExport: boolean;
  onClose: () => void;
}

export function QuickViewModal({
  fabric,
  enablePdfExport,
  onClose,
}: QuickViewModalProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!fabric) return null;

  const images = fabric.images;
  const activeImage = images[selectedIndex] ?? images[0];

  const specRows: { label: string; value: string | null | undefined }[] = [
    { label: "Reference Number", value: fabric.referenceNumber },
    { label: "Hanger Reference", value: fabric.hangerReference },
    { label: "Hanger Preparing Date", value: fabric.hangerPreparingDate },
    { label: "Style", value: fabric.style },
    { label: "Fabric Construction", value: fabric.fabricConstruction },
    { label: "Fabric Composition", value: fabric.fabricComposition },
    { label: "Yarn Count", value: fabric.yarnCount },
    { label: "Stitch Length (SL)", value: fabric.stitchLength },
    { label: "Color", value: fabric.color },
    {
      label: "GSM",
      value: fabric.gsmText || (fabric.gsm ? `${fabric.gsm}` : null),
    },
    { label: "Dyeing Batch No.", value: fabric.dyeingBatchNumber },
    { label: "M/C Specification", value: fabric.machineSpecification },
    { label: "Diameter", value: fabric.machineDiameter },
    { label: "Gauge", value: fabric.gauge },
    { label: "Finished Width", value: fabric.finishedWidth },
    { label: "Special Finish", value: fabric.specialFinish },
    { label: "Remarks", value: fabric.remarks },
  ].filter((row) => row.value !== null && row.value !== undefined && String(row.value).trim() !== "");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-md border border-[#E5E7EB] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#17234B] px-5 py-3.5 text-white">
          <div className="flex items-center gap-3 min-w-0">
            <span className="rounded bg-white/15 px-2 py-0.5 font-mono text-xs font-semibold">
              {fabric.referenceNumber}
            </span>
            <h2 id="quick-view-title" className="truncate text-sm font-semibold sm:text-base">
              {fabric.fabricName}
            </h2>
            {fabric.isDemo && (
              <span className="shrink-0 rounded bg-amber-400/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-200 ring-1 ring-amber-300/40">
                Sample / Demo
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick view"
            className="rounded p-1 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid flex-1 gap-6 overflow-y-auto p-5 md:grid-cols-2">
          {/* Left: Image Viewer */}
          <div className="space-y-3">
            <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded border border-[#E5E7EB] bg-[#F8F9FA]">
              {activeImage ? (
                <img
                  src={activeImage.imageUrl}
                  alt={activeImage.altText || fabric.fabricName}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-xs text-gray-400">
                  <Layers className="h-8 w-8" />
                  <span>No Swatch Photograph Available</span>
                </div>
              )}
              {activeImage && (
                <span className="absolute bottom-2 left-2 rounded bg-[#17234B]/85 px-2 py-0.5 text-[11px] font-medium text-white">
                  {IMAGE_TYPE_LABELS[activeImage.imageType] || activeImage.imageType}
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={`h-14 w-16 shrink-0 overflow-hidden rounded border bg-[#F8F9FA] ${
                      idx === selectedIndex
                        ? "border-[#17234B] ring-2 ring-[#17234B]/30"
                        : "border-[#E5E7EB]"
                    }`}
                  >
                    <img
                      src={img.imageUrl}
                      alt={img.altText || fabric.fabricName}
                      className="h-full w-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Specification Summary */}
          <div className="flex flex-col justify-between space-y-4">
            <div>
              {fabric.categories.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {fabric.categories.map((c) => (
                    <span
                      key={c.category.id}
                      className="rounded border border-[#E5E7EB] bg-[#F4F5F7] px-2 py-0.5 text-[11px] font-medium text-[#17234B]"
                    >
                      {c.category.name}
                    </span>
                  ))}
                </div>
              )}

              <div className="overflow-hidden rounded border border-[#E5E7EB]">
                <table className="w-full text-left text-xs">
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {specRows.map((row) => (
                      <tr key={row.label} className="bg-white">
                        <th className="w-2/5 bg-[#F4F5F7] px-3 py-2 font-semibold text-gray-600">
                          {row.label}
                        </th>
                        <td className="px-3 py-2 font-medium text-[#343A40]">{row.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E5E7EB] pt-4">
              {enablePdfExport && (
                <a
                  href={`/api/fabrics/${encodeURIComponent(fabric.slug)}/pdf`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-[#343A40] hover:bg-[#F4F5F7]"
                >
                  <FileDown className="h-4 w-4 text-[#17234B]" />
                  <span>Spec PDF</span>
                </a>
              )}
              <Link
                href={`/library/fabric/${encodeURIComponent(fabric.slug)}`}
                className="inline-flex items-center gap-1.5 rounded bg-[#17234B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#202B55]"
              >
                <span>Open Full Detail Page</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
