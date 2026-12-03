import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { IMPORT_COLUMNS } from "@/lib/import-types";

const SAMPLE_ROW: Record<(typeof IMPORT_COLUMNS)[number], string> = {
  referenceNumber: "TIL-6345-COPY",
  fabricName: "Design Waffle (CVC 53/47)",
  categories: "Waffle Fabric; Trendy Fabric",
  hangerReference: "TIL-6345",
  hangerPreparingDate: "30-Dec-24",
  style: "SH/TOLDI-225",
  fabricConstruction: "Design Waffle",
  fabricComposition: "53% Cotton & 47% Polyester",
  yarnCount: "26/1 Cb 100% Cotton & 100D/96F Polyester",
  stitchLength: "2.90mm & 2.30mm",
  color: "Green",
  gsm: "200",
  foundGsm: "206",
  dyeingBatchNumber: "R-27157",
  machineSpecification: "Dia 32, Gauge 18",
  machineDiameter: "32",
  gauge: "18",
  finishedWidth: '54" OP',
  specialFinish: "0",
  remarks: "0",
  description: "Sample import row — replace or delete before importing",
  technicalNotes: "",
  applications: "Casual tops, Pullovers",
  availableColors: "Green",
  status: "DRAFT",
};

function csvEscape(val: string): string {
  if (val.includes(",") || val.includes('"') || val.includes("\n")) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const format = (searchParams.get("format") || "xlsx").toLowerCase();

  if (format === "csv") {
    const header = IMPORT_COLUMNS.join(",");
    const sample = IMPORT_COLUMNS.map((col) => csvEscape(SAMPLE_ROW[col])).join(",");
    const csv = `${header}\r\n${sample}\r\n`;
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="fal-fabric-import-template.csv"',
      },
    });
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Fabrics Import");
  sheet.addRow([...IMPORT_COLUMNS]);
  sheet.addRow(IMPORT_COLUMNS.map((c) => SAMPLE_ROW[c]));

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF17234B" },
  };
  sheet.columns.forEach((col) => {
    col.width = 22;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return new NextResponse(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="fal-fabric-import-template.xlsx"',
    },
  });
}
