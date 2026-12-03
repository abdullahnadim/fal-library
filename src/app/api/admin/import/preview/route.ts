import ExcelJS from "exceljs";
import Papa from "papaparse";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { parseGsmFields, FABRIC_STATUS_VALUES } from "@/lib/validation";
import type { ImportPreviewRow } from "@/lib/import-types";

function getStr(obj: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const foundKey = Object.keys(obj).find(
      (k) => k.trim().toLowerCase() === key.toLowerCase()
    );
    if (foundKey !== undefined && obj[foundKey] !== null && obj[foundKey] !== undefined) {
      const s = String(obj[foundKey]).trim();
      if (s !== "") return s;
    }
  }
  return "";
}

async function parseRowsFromFile(file: File): Promise<Record<string, unknown>[]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".csv")) {
    const text = await file.text();
    const parsed = Papa.parse<Record<string, unknown>>(text, {
      header: true,
      skipEmptyLines: true,
    });
    return parsed.data || [];
  }

  if (name.endsWith(".xlsx") || name.endsWith(".xls")) {
    const buffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.worksheets[0];
    if (!sheet) return [];

    const headers: string[] = [];
    const rows: Record<string, unknown>[] = [];
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) {
        row.eachCell((cell, colNumber) => {
          headers[colNumber] = String(cell.value ?? "").trim();
        });
      } else {
        const record: Record<string, unknown> = {};
        let hasData = false;
        row.eachCell((cell, colNumber) => {
          const header = headers[colNumber];
          if (header) {
            const val =
              cell.value && typeof cell.value === "object" && "text" in cell.value
                ? cell.value.text
                : cell.value;
            if (val !== null && val !== undefined && String(val).trim() !== "") {
              hasData = true;
              record[header] = String(val).trim();
            }
          }
        });
        if (hasData) rows.push(record);
      }
    });
    return rows;
  }

  throw new Error("Unsupported file format. Upload a .csv or .xlsx spreadsheet.");
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Import file is required." }, { status: 400 });
    }

    const rawRows = await parseRowsFromFile(file);
    if (rawRows.length === 0) {
      return NextResponse.json(
        { error: "The uploaded file contains no data rows." },
        { status: 400 }
      );
    }

    const [existingFabrics, allCategories] = await Promise.all([
      prisma.fabric.findMany({ select: { referenceNumber: true } }),
      prisma.category.findMany({ select: { id: true, name: true, slug: true } }),
    ]);

    const dbRefs = new Set(existingFabrics.map((f) => f.referenceNumber.toLowerCase()));
    const seenRefsInFile = new Map<string, number>();

    const previewRows: ImportPreviewRow[] = rawRows.map((raw, idx) => {
      const rowNumber = idx + 2; // 1-based header + row
      const errors: string[] = [];
      const warnings: string[] = [];

      const referenceNumber = getStr(
        raw,
        "referenceNumber",
        "refNo",
        "Ref No",
        "Reference Number"
      );
      const fabricName = getStr(raw, "fabricName", "Fabric Name", "name");

      if (!referenceNumber) {
        errors.push("Missing required Reference Number.");
      } else {
        const lowerRef = referenceNumber.toLowerCase();
        if (dbRefs.has(lowerRef)) {
          errors.push(`Duplicate: "${referenceNumber}" already exists in database.`);
        }
        const firstSeen = seenRefsInFile.get(lowerRef);
        if (firstSeen !== undefined) {
          errors.push(
            `Duplicate inside file: "${referenceNumber}" also appears on row ${firstSeen}.`
          );
        } else {
          seenRefsInFile.set(lowerRef, rowNumber);
        }
      }

      if (!fabricName) {
        errors.push("Missing required Fabric Name.");
      }

      const rawGsm = getStr(raw, "gsm", "GSM");
      const rawFoundGsm = getStr(raw, "foundGsm", "Found GSM");
      const gsmParsed = parseGsmFields(rawGsm, rawFoundGsm);

      if (rawGsm && gsmParsed.gsm === null) {
        errors.push(`Invalid GSM value "${rawGsm}".`);
      }

      const rawStatus = getStr(raw, "status", "Status").toUpperCase();
      let status: "DRAFT" | "PUBLISHED" | "ARCHIVED" = "DRAFT";
      if (rawStatus) {
        if (
          FABRIC_STATUS_VALUES.includes(
            rawStatus as (typeof FABRIC_STATUS_VALUES)[number]
          )
        ) {
          status = rawStatus as "DRAFT" | "PUBLISHED" | "ARCHIVED";
        } else {
          errors.push(
            `Invalid status "${rawStatus}". Allowed: DRAFT, PUBLISHED, ARCHIVED.`
          );
        }
      }

      const categoriesRaw = getStr(raw, "categories", "category", "Category");
      const matchedCategoryIds: string[] = [];
      if (categoriesRaw) {
        const parts = categoriesRaw
          .split(/[;,]/)
          .map((s) => s.trim())
          .filter(Boolean);
        for (const p of parts) {
          const found = allCategories.find(
            (c) =>
              c.name.toLowerCase() === p.toLowerCase() ||
              c.slug.toLowerCase() === p.toLowerCase()
          );
          if (found) {
            matchedCategoryIds.push(found.id);
          } else {
            warnings.push(`Unknown category "${p}" (ignored).`);
          }
        }
      }

      return {
        rowNumber,
        referenceNumber,
        fabricName,
        categories: categoriesRaw,
        matchedCategoryIds,
        hangerReference: getStr(raw, "hangerReference") || null,
        hangerPreparingDate: getStr(raw, "hangerPreparingDate", "date") || null,
        style: getStr(raw, "style") || null,
        fabricConstruction: getStr(raw, "fabricConstruction", "construction") || null,
        fabricComposition: getStr(raw, "fabricComposition", "composition") || null,
        yarnCount: getStr(raw, "yarnCount") || null,
        stitchLength: getStr(raw, "stitchLength", "sl") || null,
        color: getStr(raw, "color") || null,
        gsm: gsmParsed.gsm,
        foundGsm: gsmParsed.foundGsm,
        gsmText: gsmParsed.gsmText,
        dyeingBatchNumber: getStr(raw, "dyeingBatchNumber", "batchNo") || null,
        machineSpecification: getStr(raw, "machineSpecification", "mcSpec") || null,
        machineDiameter: getStr(raw, "machineDiameter", "diameter", "dia") || null,
        gauge: getStr(raw, "gauge") || null,
        finishedWidth: getStr(raw, "finishedWidth", "width") || null,
        specialFinish: getStr(raw, "specialFinish") || null,
        remarks: getStr(raw, "remarks") || null,
        description: getStr(raw, "description") || null,
        technicalNotes: getStr(raw, "technicalNotes") || null,
        applications: getStr(raw, "applications") || null,
        availableColors: getStr(raw, "availableColors") || null,
        status,
        valid: errors.length === 0,
        errors,
        warnings,
      };
    });

    const validCount = previewRows.filter((r) => r.valid).length;
    const errorCount = previewRows.length - validCount;

    return NextResponse.json({
      summary: {
        totalRows: previewRows.length,
        validCount,
        errorCount,
      },
      rows: previewRows,
    });
  } catch (error) {
    console.error("Import preview error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to parse import file.",
      },
      { status: 400 }
    );
  }
}
