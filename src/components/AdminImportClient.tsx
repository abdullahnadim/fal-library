"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
} from "lucide-react";
import type { ImportPreviewRow } from "@/lib/import-types";

export function AdminImportClient() {
  const [preview, setPreview] = useState<{
    summary: { totalRows: number; validCount: number; errorCount: number };
    rows: ImportPreviewRow[];
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [importResult, setImportResult] = useState<{
    importedCount: number;
    rejectedCount: number;
    rejected: { rowNumber?: number; referenceNumber?: string; reason: string }[];
  } | null>(null);

  async function handleFileUpload(file: File) {
    setError("");
    setImportResult(null);
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/import/preview", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to parse file.");
        setPreview(null);
        return;
      }
      setPreview(data);
    } catch {
      setError("Network error while parsing file.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmImport() {
    if (!preview) return;
    const validRows = preview.rows.filter((r) => r.valid);
    if (validRows.length === 0) return;

    setImporting(true);
    setError("");
    try {
      const res = await fetch("/api/admin/import/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: validRows }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Import failed.");
        return;
      }
      setImportResult(data);
      setPreview(null);
    } catch {
      setError("Network error during import confirmation.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#17234B]">
            Bulk CSV / Excel Fabric Import
          </h1>
          <p className="mt-0.5 text-xs text-gray-500">
            Download the template, upload your spreadsheet, inspect validation errors, and confirm
            valid rows. Invalid records are never silently skipped.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/api/admin/import/template?format=csv"
            className="inline-flex items-center gap-1.5 rounded border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-[#343A40] hover:bg-gray-50"
          >
            <Download className="h-3.5 w-3.5 text-[#17234B]" />
            <span>CSV Template</span>
          </a>
          <a
            href="/api/admin/import/template?format=xlsx"
            className="inline-flex items-center gap-1.5 rounded bg-[#17234B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#202B55]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Excel (.xlsx) Template</span>
          </a>
        </div>
      </div>

      {/* Upload Dropzone */}
      <div className="rounded-md border border-dashed border-[#17234B]/40 bg-white p-8 text-center">
        <Upload className="mx-auto mb-2 h-8 w-8 text-[#17234B]" />
        <p className="text-sm font-semibold text-[#17234B]">
          Upload CSV or Excel (.xlsx) Fabric Sheet
        </p>
        <p className="mt-1 text-xs text-gray-500">
          Required columns: <code className="font-mono">referenceNumber</code>,{" "}
          <code className="font-mono">fabricName</code>. Separate multiple categories with{" "}
          <code className="font-mono">;</code>
        </p>
        <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded bg-[#17234B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#202B55]">
          <span>{loading ? "Validating File..." : "Select Spreadsheet File"}</span>
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            disabled={loading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileUpload(file);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      {error && (
        <div className="rounded border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Import Result Summary */}
      {importResult && (
        <div className="space-y-3 rounded-md border border-emerald-200 bg-emerald-50 p-5 text-xs text-emerald-900">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              <span>Import Summary</span>
            </div>
            <Link
              href="/admin/fabrics"
              className="rounded bg-emerald-700 px-3 py-1.5 font-semibold text-white hover:bg-emerald-800"
            >
              View Fabrics List
            </Link>
          </div>
          <p>
            Imported <strong>{importResult.importedCount}</strong> fabric records. Rejected{" "}
            <strong>{importResult.rejectedCount}</strong> rows.
          </p>
          {importResult.rejected.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-red-700">
              {importResult.rejected.map((r, i) => (
                <li key={i}>
                  Row {r.rowNumber ?? "?"} ({r.referenceNumber || "No Ref"}): {r.reason}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Preview Table */}
      {preview && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-[#E5E7EB] bg-white px-5 py-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span>
                Total Rows: <strong>{preview.summary.totalRows}</strong>
              </span>
              <span className="text-emerald-700">
                Valid Rows: <strong>{preview.summary.validCount}</strong>
              </span>
              <span className="text-red-700">
                Errors / Duplicates: <strong>{preview.summary.errorCount}</strong>
              </span>
            </div>

            <button
              type="button"
              disabled={importing || preview.summary.validCount === 0}
              onClick={handleConfirmImport}
              className="inline-flex items-center gap-1.5 rounded bg-[#17234B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#202B55] disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {importing
                  ? "Importing..."
                  : `Confirm Import (${preview.summary.validCount} Valid Rows)`}
              </span>
            </button>
          </div>

          <div className="overflow-x-auto rounded-md border border-[#E5E7EB] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5E7EB] bg-[#F4F5F7] text-[11px] font-semibold uppercase text-gray-600">
                <tr>
                  <th className="px-3 py-2.5">Row</th>
                  <th className="px-3 py-2.5">Validation</th>
                  <th className="px-3 py-2.5">Ref No.</th>
                  <th className="px-3 py-2.5">Fabric Name</th>
                  <th className="px-3 py-2.5">Composition</th>
                  <th className="px-3 py-2.5">GSM</th>
                  <th className="px-3 py-2.5">Issues / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {preview.rows.map((row) => (
                  <tr
                    key={row.rowNumber}
                    className={row.valid ? "bg-white" : "bg-red-50/50"}
                  >
                    <td className="px-3 py-2 font-mono">{row.rowNumber}</td>
                    <td className="px-3 py-2">
                      {row.valid ? (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" />
                          VALID
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-800">
                          <AlertCircle className="h-3 w-3" />
                          ERROR
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 font-mono font-bold text-[#17234B]">
                      {row.referenceNumber || "—"}
                    </td>
                    <td className="px-3 py-2">{row.fabricName || "—"}</td>
                    <td className="px-3 py-2 text-gray-600">
                      {row.fabricComposition || "—"}
                    </td>
                    <td className="px-3 py-2 font-mono">{row.gsmText || "—"}</td>
                    <td className="px-3 py-2">
                      {row.errors.map((err, idx) => (
                        <p key={idx} className="font-medium text-red-700">
                          • {err}
                        </p>
                      ))}
                      {row.warnings.map((w, idx) => (
                        <p key={idx} className="text-amber-700">
                          • {w}
                        </p>
                      ))}
                      {row.errors.length === 0 && row.warnings.length === 0 && (
                        <span className="text-gray-400">Ready to import</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
