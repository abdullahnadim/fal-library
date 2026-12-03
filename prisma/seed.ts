import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function createDemoPlaceholderSvg(opts: {
  filename: string;
  refNo: string;
  title: string;
  colorName: string;
  swatchHex: string;
  textHex: string;
  gsmLabel: string;
}) {
  const dir = path.join(process.cwd(), "public", "uploads", "samples");
  fs.mkdirSync(dir, { recursive: true });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
  <defs>
    <pattern id="knit" width="16" height="16" patternUnits="userSpaceOnUse">
      <path d="M0 8 L8 0 L16 8 L8 16 Z" fill="none" stroke="${opts.textHex}" stroke-opacity="0.14" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="800" height="600" fill="${opts.swatchHex}"/>
  <rect width="800" height="600" fill="url(#knit)"/>
  <rect x="40" y="40" width="720" height="520" fill="none" stroke="${opts.textHex}" stroke-opacity="0.28" stroke-width="2" stroke-dasharray="10 6"/>
  <rect x="140" y="185" width="520" height="230" rx="6" fill="#FFFFFF" fill-opacity="0.93" stroke="#17234B" stroke-width="2"/>
  <text x="400" y="232" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="14" font-weight="700" letter-spacing="2" fill="#991B1B">DEMO PLACEHOLDER — NOT ACTUAL NTG INVENTORY</text>
  <text x="400" y="276" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="700" fill="#17234B">${opts.refNo}</text>
  <text x="400" y="312" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="600" fill="#343A40">${opts.title}</text>
  <text x="400" y="346" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="15" fill="#4B5563">${opts.colorName} • ${opts.gsmLabel}</text>
  <text x="400" y="386" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="13" fill="#6B7280">Upload real swatch photograph from Admin Panel</text>
</svg>`;
  fs.writeFileSync(path.join(dir, opts.filename), svg, "utf-8");
  return `/uploads/samples/${opts.filename}`;
}

const INITIAL_CATEGORIES = [
  { name: "Trendy Fabric", slug: "trendy-fabric", sortOrder: 1 },
  { name: "Premium Pick", slug: "premium-pick", sortOrder: 2 },
  { name: "Basic Single Jersey", slug: "basic-single-jersey", sortOrder: 3 },
  { name: "Stretch Single Jersey", slug: "stretch-single-jersey", sortOrder: 4 },
  { name: "Heavy Jersey", slug: "heavy-jersey", sortOrder: 5 },
  { name: "High Value Fiber Fabric", slug: "high-value-fiber-fabric", sortOrder: 6 },
  { name: "Sustainable Fabric", slug: "sustainable-fabric", sortOrder: 7 },
  { name: "Fancy Spinning Fabric", slug: "fancy-spinning-fabric", sortOrder: 8 },
  { name: "2-Thread Plush Fabric", slug: "2-thread-plush-fabric", sortOrder: 9 },
  { name: "3-Thread Fleece", slug: "3-thread-fleece", sortOrder: 10 },
  { name: "Rib Fabric", slug: "rib-fabric", sortOrder: 11 },
  { name: "Pique Fabric", slug: "pique-fabric", sortOrder: 12 },
  { name: "Interlock Fabric", slug: "interlock-fabric", sortOrder: 13 },
  { name: "Waffle Fabric", slug: "waffle-fabric", sortOrder: 14 },
  { name: "Other Fabric", slug: "other-fabric", sortOrder: 15 },
];

async function main() {
  console.log("Seeding Fashion Asia Limited — Digital Library database...");

  // 1. Seed Administrator from environment variables (or generate a one-time random password)
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@ntg.com.bd").trim().toLowerCase();
  const envAdminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
  const generatedAdminPassword = envAdminPassword || crypto.randomBytes(12).toString("base64url");

  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const adminPasswordHash = await bcrypt.hash(generatedAdminPassword, 10);
    await prisma.user.create({
      data: {
        email: adminEmail,
        name: "NTG Library Administrator",
        passwordHash: adminPasswordHash,
        role: "ADMIN",
        isActive: true,
      },
    });
    if (!envAdminPassword) {
      console.log(`Created initial admin (${adminEmail}) with generated password: ${generatedAdminPassword}`);
      console.log("Store this password securely and change it after first sign-in.");
    } else {
      console.log(`Created initial admin (${adminEmail}) using SEED_ADMIN_PASSWORD.`);
    }
  }

  // Optional client demo account if explicitly configured via environment variables
  const clientEmail = process.env.SEED_CLIENT_EMAIL?.trim().toLowerCase();
  const clientPassword = process.env.SEED_CLIENT_PASSWORD?.trim();
  if (clientEmail && clientPassword) {
    const clientPasswordHash = await bcrypt.hash(clientPassword, 10);
    await prisma.user.upsert({
      where: { email: clientEmail },
      update: {},
      create: {
        email: clientEmail,
        name: "Registered Buyer Account",
        passwordHash: clientPasswordHash,
        role: "CLIENT",
        isActive: true,
      },
    });
  }

  // 2. Seed Settings
  const envPasscode = process.env.SEED_LIBRARY_PASSCODE?.trim();
  const passcodeHash = envPasscode ? await bcrypt.hash(envPasscode, 10) : null;
  await prisma.appSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      accessMode: "PUBLIC",
      ...(passcodeHash ? { libraryPasscodeHash: passcodeHash } : {}),
      enablePdfExport: true,
      companyName: "Northern Tosrifa Group",
      divisionName: "Fashion Asia Limited",
      companyAddress:
        "4/2 A, Plot-49 & 57, 135 Gopalpur, Munnu Nagar, Tongi, Gazipur, Bangladesh",
      companyPhone: "+88-02-9817461-63",
      companyEmail: "info@ntg.com.bd",
      companyWebsite: "https://www.ntg.com.bd",
    },
  });

  // 3. Seed Categories
  const categoryMap = new Map<string, string>();
  for (const cat of INITIAL_CATEGORIES) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, sortOrder: cat.sortOrder },
      create: {
        name: cat.name,
        slug: cat.slug,
        sortOrder: cat.sortOrder,
        isActive: true,
      },
    });
    categoryMap.set(cat.slug, saved.id);
  }

  // 4. Seed Physical Hanger Sample: TIL-6345
  const til6345 = await prisma.fabric.upsert({
    where: { referenceNumber: "TIL-6345" },
    update: {},
    create: {
      referenceNumber: "TIL-6345",
      hangerReference: "TIL-6345",
      fabricName: "Design Waffle (CVC 53/47)",
      slug: "til-6345-design-waffle",
      hangerPreparingDate: "30-Dec-24",
      style: "SH/TOLDI-225",
      fabricConstruction: "Design Waffle",
      fabricComposition: "53% Cotton & 47% Polyester",
      yarnCount: "26/1 Cb 100% Cotton & 100D/96F Polyester",
      stitchLength: "2.90mm & 2.30mm",
      color: "Green",
      gsm: 200,
      foundGsm: 206,
      gsmText: "200 (Found: 206)",
      dyeingBatchNumber: "R-27157",
      machineSpecification: "Dia 32, Gauge 18",
      machineDiameter: "32",
      gauge: "18",
      finishedWidth: '54" OP',
      specialFinish: "0",
      remarks: "0",
      description:
        "Reference sample digitized directly from the supplied Northern Tosrifa Group physical fabric hanger (TIL-6345). The current image shows the full physical hanger and printed specification card; a dedicated close-up swatch photograph can be uploaded by an administrator.",
      technicalNotes: "Values transcribed from physical hanger label TIL-6345.",
      status: "PUBLISHED",
      isPublished: true,
      isFeatured: true,
      isDemo: true,
      dataSource: "PHYSICAL_HANGER_SAMPLE",
      categories: {
        create: [
          { categoryId: categoryMap.get("waffle-fabric")!, isPrimary: true },
          { categoryId: categoryMap.get("trendy-fabric")!, isPrimary: false },
        ],
      },
      images: {
        create: [
          {
            imageUrl: "/uploads/samples/til-6345-hanger.jpg",
            originalUrl: "/uploads/samples/til-6345-hanger.jpg",
            imageType: "FULL_HANGER",
            altText: "Northern Tosrifa Group Physical Hanger TIL-6345 — Design Waffle Green",
            sortOrder: 0,
            isPrimary: true,
          },
        ],
      },
    },
  });
  console.log("Seeded primary hanger sample:", til6345.referenceNumber);

  // 5. Seed clearly marked [DEMO] placeholder fabrics for filter/layout verification
  const demoRecords = [
    {
      referenceNumber: "DEMO-SJ-101",
      fabricName: "[DEMO] Combed Single Jersey",
      slug: "demo-sj-101-combed-single-jersey",
      fabricConstruction: "Single Jersey",
      fabricComposition: "100% Combed Cotton",
      yarnCount: "30/1 Combed Cotton",
      stitchLength: "2.85mm",
      color: "Navy",
      gsm: 160,
      gsmText: "160",
      machineSpecification: "Dia 30, Gauge 24",
      machineDiameter: "30",
      gauge: "24",
      finishedWidth: '72" OP',
      status: "PUBLISHED",
      isPublished: true,
      isFeatured: true,
      categorySlugs: ["basic-single-jersey"],
      swatchHex: "#1E2D5A",
      textHex: "#FFFFFF",
      filename: "demo-sj-101.svg",
    },
    {
      referenceNumber: "DEMO-STJ-102",
      fabricName: "[DEMO] Stretch Cotton Elastane Jersey",
      slug: "demo-stj-102-stretch-jersey",
      fabricConstruction: "Single Jersey Elastane",
      fabricComposition: "95% Cotton & 5% Elastane",
      yarnCount: "32/1 Combed Cotton + 40D Elastane",
      stitchLength: "2.75mm",
      color: "Burgundy",
      gsm: 185,
      gsmText: "185",
      machineSpecification: "Dia 30, Gauge 28",
      machineDiameter: "30",
      gauge: "28",
      finishedWidth: '68" OP',
      status: "PUBLISHED",
      isPublished: true,
      isFeatured: false,
      categorySlugs: ["stretch-single-jersey", "premium-pick"],
      swatchHex: "#6D2337",
      textHex: "#FFFFFF",
      filename: "demo-stj-102.svg",
    },
    {
      referenceNumber: "DEMO-PQ-201",
      fabricName: "[DEMO] Classic Lacoste Pique",
      slug: "demo-pq-201-classic-pique",
      fabricConstruction: "Single Pique",
      fabricComposition: "100% Cotton",
      yarnCount: "24/1 Carded Cotton",
      stitchLength: "3.10mm",
      color: "Forest Green",
      gsm: 210,
      gsmText: "210",
      machineSpecification: "Dia 30, Gauge 22",
      machineDiameter: "30",
      gauge: "22",
      finishedWidth: '74" OP',
      status: "PUBLISHED",
      isPublished: true,
      isFeatured: false,
      categorySlugs: ["pique-fabric"],
      swatchHex: "#1B4D3E",
      textHex: "#FFFFFF",
      filename: "demo-pq-201.svg",
    },
    {
      referenceNumber: "DEMO-FL-301",
      fabricName: "[DEMO] 3-Thread Brushed Fleece",
      slug: "demo-fl-301-brushed-fleece",
      fabricConstruction: "3-Thread Fleece",
      fabricComposition: "80% Cotton & 20% Polyester",
      yarnCount: "30/1 + 10/1 Cotton + 150D Polyester",
      stitchLength: "4.20mm",
      color: "Heather Grey",
      gsm: 320,
      gsmText: "320",
      machineSpecification: "Dia 30, Gauge 20",
      machineDiameter: "30",
      gauge: "20",
      finishedWidth: '72" OP',
      specialFinish: "Brush & Enzyme",
      status: "PUBLISHED",
      isPublished: true,
      isFeatured: true,
      categorySlugs: ["3-thread-fleece", "heavy-jersey"],
      swatchHex: "#9CA3AF",
      textHex: "#111827",
      filename: "demo-fl-301.svg",
    },
    {
      referenceNumber: "DEMO-RB-401",
      fabricName: "[DEMO] 1x1 Elastane Rib",
      slug: "demo-rb-401-elastane-rib",
      fabricConstruction: "1x1 Rib",
      fabricComposition: "96% Cotton & 4% Elastane",
      yarnCount: "30/1 Combed Cotton + 40D Elastane",
      color: "Charcoal",
      gsm: 240,
      gsmText: "240",
      machineSpecification: "Dia 30, Gauge 18",
      machineDiameter: "30",
      gauge: "18",
      finishedWidth: '60" OP',
      status: "PUBLISHED",
      isPublished: true,
      isFeatured: false,
      categorySlugs: ["rib-fabric"],
      swatchHex: "#374151",
      textHex: "#FFFFFF",
      filename: "demo-rb-401.svg",
    },
    {
      referenceNumber: "DEMO-IL-501",
      fabricName: "[DEMO] Compact Double Interlock",
      slug: "demo-il-501-compact-interlock",
      fabricConstruction: "Interlock",
      fabricComposition: "100% Organic Cotton",
      yarnCount: "40/1 Compact Organic Cotton",
      color: "Ivory",
      gsm: 220,
      gsmText: "220",
      machineSpecification: "Dia 34, Gauge 24",
      machineDiameter: "34",
      gauge: "24",
      finishedWidth: '66" OP',
      status: "PUBLISHED",
      isPublished: true,
      isFeatured: false,
      categorySlugs: ["interlock-fabric", "sustainable-fabric"],
      swatchHex: "#E5E0D5",
      textHex: "#1F2937",
      filename: "demo-il-501.svg",
    },
    {
      referenceNumber: "DEMO-DRAFT-999",
      fabricName: "[DEMO DRAFT] Unpublished Test Swatch",
      slug: "demo-draft-999-unpublished-test",
      fabricConstruction: "2-Thread French Terry",
      fabricComposition: "60% Recycled Cotton & 40% Recycled Polyester",
      yarnCount: "26/1 + 16/1",
      color: "Slate Blue",
      gsm: 260,
      gsmText: "260",
      machineSpecification: "Dia 30, Gauge 20",
      machineDiameter: "30",
      gauge: "20",
      finishedWidth: '72" OP',
      status: "DRAFT",
      isPublished: false,
      isFeatured: false,
      categorySlugs: ["2-thread-plush-fabric", "sustainable-fabric"],
      swatchHex: "#475569",
      textHex: "#FFFFFF",
      filename: "demo-draft-999.svg",
    },
  ];

  for (const item of demoRecords) {
    const svgUrl = createDemoPlaceholderSvg({
      filename: item.filename,
      refNo: item.referenceNumber,
      title: item.fabricName.replace("[DEMO] ", "").replace("[DEMO DRAFT] ", ""),
      colorName: item.color,
      swatchHex: item.swatchHex,
      textHex: item.textHex,
      gsmLabel: `${item.gsm} GSM`,
    });

    await prisma.fabric.upsert({
      where: { referenceNumber: item.referenceNumber },
      update: {},
      create: {
        referenceNumber: item.referenceNumber,
        fabricName: item.fabricName,
        slug: item.slug,
        fabricConstruction: item.fabricConstruction,
        fabricComposition: item.fabricComposition,
        yarnCount: item.yarnCount,
        stitchLength: item.stitchLength ?? null,
        color: item.color,
        gsm: item.gsm,
        gsmText: item.gsmText,
        machineSpecification: item.machineSpecification,
        machineDiameter: item.machineDiameter,
        gauge: item.gauge,
        finishedWidth: item.finishedWidth,
        specialFinish: item.specialFinish ?? null,
        description:
          "Demonstration record created to illustrate multi-category browsing, GSM filtering, and search. Replace or archive once actual NTG fabric swatches are uploaded.",
        status: item.status,
        isPublished: item.isPublished,
        isFeatured: item.isFeatured,
        isDemo: true,
        dataSource: "MANUAL",
        categories: {
          create: item.categorySlugs.map((slug, idx) => ({
            categoryId: categoryMap.get(slug)!,
            isPrimary: idx === 0,
          })),
        },
        images: {
          create: [
            {
              imageUrl: svgUrl,
              originalUrl: svgUrl,
              imageType: "MAIN_SWATCH",
              altText: `${item.fabricName} placeholder swatch`,
              sortOrder: 0,
              isPrimary: true,
            },
          ],
        },
      },
    });
  }

  console.log("Database seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
