import fs from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";
import sharp from "sharp";
import { NextResponse } from "next/server";
import { canAccessLibrary } from "@/lib/settings";
import { getPublishedFabricDetail } from "@/lib/catalog";

async function loadImageBufferForPdf(imageUrl: string): Promise<Buffer | null> {
  let raw: Buffer;
  let ext = "";

  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
    const res = await fetch(imageUrl);
    if (!res.ok) return null;
    raw = Buffer.from(await res.arrayBuffer());
    ext = path.extname(new URL(imageUrl).pathname).toLowerCase();
  } else {
    const safeRel = imageUrl.replace(/^\/+/, "");
    const fullPath = path.join(process.cwd(), "public", safeRel);
    if (!fs.existsSync(fullPath)) return null;
    raw = fs.readFileSync(fullPath);
    ext = path.extname(fullPath).toLowerCase();
  }

  if (ext === ".png" || ext === ".jpg" || ext === ".jpeg") {
    return raw;
  }
  // Convert WebP or SVG to PNG buffer for PDFKit embedding
  return sharp(raw).png().toBuffer();
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const access = await canAccessLibrary();
  if (!access.allowed) {
    return NextResponse.json({ error: "Access denied" }, { status: 401 });
  }

  const isAdmin = access.user?.role === "ADMIN";
  if (!access.settings.enablePdfExport && !isAdmin) {
    return NextResponse.json(
      { error: "PDF export is disabled by administrator settings." },
      { status: 403 }
    );
  }

  const { slug } = await context.params;
  const detail = await getPublishedFabricDetail(decodeURIComponent(slug), isAdmin);
  if (!detail) {
    return NextResponse.json({ error: "Fabric not found." }, { status: 404 });
  }

  const { fabric } = detail;
  const logoBuffer = await loadImageBufferForPdf("/brand/fal-logo.png");
  const primaryImage = fabric.images[0];
  const primaryBuffer = primaryImage
    ? await loadImageBufferForPdf(primaryImage.imageUrl)
    : null;

  const pdfBuffer = await new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 42,
      info: {
        Title: `${fabric.referenceNumber} - ${fabric.fabricName}`,
        Author: access.settings.companyName,
        Subject: "Digital Fabric Specification Sheet",
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const pageWidth = doc.page.width - 84;

    // Header Bar
    if (logoBuffer) {
      doc.image(logoBuffer, 42, 36, { fit: [48, 48] });
    }

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor("#6B7280")
      .text(access.settings.companyName.toUpperCase(), 100, 40);
    doc
      .font("Helvetica-Bold")
      .fontSize(15)
      .fillColor("#17234B")
      .text(`${access.settings.divisionName} — Digital Fabric Library`, 100, 55);

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#4B5563")
      .text("FABRIC SPECIFICATION SHEET", 42, 42, { align: "right", width: pageWidth });
    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor("#17234B")
      .text(fabric.referenceNumber, 42, 56, { align: "right", width: pageWidth });

    doc.moveTo(42, 95).lineTo(42 + pageWidth, 95).lineWidth(1.5).strokeColor("#17234B").stroke();

    // Title & Category Banner
    let y = 108;
    doc
      .font("Helvetica-Bold")
      .fontSize(16)
      .fillColor("#17234B")
      .text(fabric.fabricName, 42, y, { width: pageWidth });
    y = doc.y + 4;

    const categoryNames = fabric.categories.map((c) => c.category.name).join(" • ");
    if (categoryNames) {
      doc
        .font("Helvetica")
        .fontSize(9.5)
        .fillColor("#4B5563")
        .text(`Category: ${categoryNames}`, 42, y);
      y = doc.y + 6;
    }

    if (fabric.isDemo) {
      doc
        .rect(42, y, pageWidth, 20)
        .fillAndStroke("#FEF3C7", "#F59E0B");
      doc
        .font("Helvetica-Bold")
        .fontSize(8.5)
        .fillColor("#92400E")
        .text(
          fabric.dataSource === "PHYSICAL_HANGER_SAMPLE"
            ? "REFERENCE SAMPLE RECORD — DIGITIZED FROM SUPPLIED NTG HANGER PHOTOGRAPH"
            : "DEMONSTRATION RECORD — FOR CATALOG LAYOUT & TESTING ONLY",
          50,
          y + 6
        );
      y += 28;
    }

    // Main Photograph Box
    if (primaryBuffer) {
      doc.rect(42, y, pageWidth, 195).fillAndStroke("#F8F9FA", "#E5E7EB");
      doc.image(primaryBuffer, 50, y + 8, {
        fit: [pageWidth - 16, 179],
        align: "center",
        valign: "center",
      });
      y += 208;
    }

    // Specifications Table
    const rows: [string, string][] = (
      [
        ["Reference Number", fabric.referenceNumber],
        ["Hanger Reference", fabric.hangerReference ?? ""],
        ["Hanger Preparing Date", fabric.hangerPreparingDate ?? ""],
        ["Style", fabric.style ?? ""],
        ["Fabric Construction", fabric.fabricConstruction ?? ""],
        ["Fabric Composition", fabric.fabricComposition ?? ""],
        ["Yarn Count", fabric.yarnCount ?? ""],
        ["Stitch Length (SL)", fabric.stitchLength ?? ""],
        ["Color", fabric.color ?? ""],
        ["GSM", fabric.gsmText || (fabric.gsm ? String(fabric.gsm) : "")],
        ["Dyeing Batch Number", fabric.dyeingBatchNumber ?? ""],
        ["Machine Specification", fabric.machineSpecification ?? ""],
        ["Diameter", fabric.machineDiameter ?? ""],
        ["Gauge", fabric.gauge ?? ""],
        ["Finished Width", fabric.finishedWidth ?? ""],
        ["Special Finish", fabric.specialFinish ?? ""],
        ["Remarks", fabric.remarks ?? ""],
      ] as [string, string][]
    ).filter(([, val]) => val.trim() !== "");

    doc.rect(42, y, pageWidth, 22).fill("#17234B");
    doc
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .fillColor("#FFFFFF")
      .text("TECHNICAL SPECIFICATIONS", 50, y + 7);
    y += 22;

    const labelColW = 165;
    const valColW = pageWidth - labelColW;

    for (const [label, value] of rows) {
      const rowHeight = Math.max(
        20,
        doc.heightOfString(value, { width: valColW - 16 }) + 10
      );
      if (y + rowHeight > doc.page.height - 80) {
        doc.addPage();
        y = 42;
      }

      doc.rect(42, y, labelColW, rowHeight).fillAndStroke("#F4F5F7", "#E5E7EB");
      doc.rect(42 + labelColW, y, valColW, rowHeight).fillAndStroke("#FFFFFF", "#E5E7EB");

      doc
        .font("Helvetica-Bold")
        .fontSize(8.5)
        .fillColor("#374151")
        .text(label, 50, y + 6, { width: labelColW - 12 });
      doc
        .font("Helvetica")
        .fontSize(8.5)
        .fillColor("#111827")
        .text(value, 42 + labelColW + 8, y + 6, { width: valColW - 16 });

      y += rowHeight;
    }

    // Optional Notes
    if (fabric.description || fabric.applications) {
      y += 12;
      if (y > doc.page.height - 100) {
        doc.addPage();
        y = 42;
      }
      if (fabric.description) {
        doc.font("Helvetica-Bold").fontSize(9).fillColor("#17234B").text("Description", 42, y);
        doc
          .font("Helvetica")
          .fontSize(8.5)
          .fillColor("#4B5563")
          .text(fabric.description, 42, doc.y + 2, { width: pageWidth });
        y = doc.y + 8;
      }
      if (fabric.applications) {
        doc
          .font("Helvetica-Bold")
          .fontSize(9)
          .fillColor("#17234B")
          .text("Applications", 42, y);
        doc
          .font("Helvetica")
          .fontSize(8.5)
          .fillColor("#4B5563")
          .text(fabric.applications, 42, doc.y + 2, { width: pageWidth });
      }
    }

    // Corporate Footer
    const footerY = doc.page.height - 54;
    doc.moveTo(42, footerY).lineTo(42 + pageWidth, footerY).lineWidth(0.5).strokeColor("#D1D5DB").stroke();
    doc
      .font("Helvetica")
      .fontSize(7.5)
      .fillColor("#6B7280")
      .text(
        `${access.settings.companyName} (${access.settings.divisionName}) • ${access.settings.companyAddress}`,
        42,
        footerY + 6,
        { width: pageWidth, align: "center" }
      );
    doc.text(
      `Tel: ${access.settings.companyPhone} • Email: ${access.settings.companyEmail} • Web: ${access.settings.companyWebsite}`,
      42,
      footerY + 17,
      { width: pageWidth, align: "center" }
    );

    doc.end();
  });

  const safeFilename = `${fabric.referenceNumber.replace(/[^a-zA-Z0-9_-]/g, "_")}-spec.pdf`;

  return new NextResponse(new Uint8Array(pdfBuffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${safeFilename}"`,
    },
  });
}
