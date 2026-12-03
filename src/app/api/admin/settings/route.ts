import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { getAppSettings } from "@/lib/settings";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const settings = await getAppSettings();
  const row = await prisma.appSetting.findUnique({ where: { id: "default" } });

  return NextResponse.json({
    settings,
    hasPasscode: Boolean(row?.libraryPasscodeHash),
  });
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const accessMode = ["PUBLIC", "PASSWORD", "AUTHENTICATED"].includes(body.accessMode)
      ? body.accessMode
      : undefined;

    let libraryPasscodeHash: string | undefined;
    if (typeof body.newPasscode === "string" && body.newPasscode.trim() !== "") {
      libraryPasscodeHash = await hashPassword(body.newPasscode.trim());
    }

    const updated = await prisma.appSetting.upsert({
      where: { id: "default" },
      update: {
        ...(accessMode ? { accessMode } : {}),
        ...(libraryPasscodeHash ? { libraryPasscodeHash } : {}),
        ...(typeof body.enablePdfExport === "boolean"
          ? { enablePdfExport: body.enablePdfExport }
          : {}),
        ...(typeof body.companyName === "string" ? { companyName: body.companyName.trim() } : {}),
        ...(typeof body.divisionName === "string"
          ? { divisionName: body.divisionName.trim() }
          : {}),
        ...(typeof body.companyAddress === "string"
          ? { companyAddress: body.companyAddress.trim() }
          : {}),
        ...(typeof body.companyPhone === "string"
          ? { companyPhone: body.companyPhone.trim() }
          : {}),
        ...(typeof body.companyEmail === "string"
          ? { companyEmail: body.companyEmail.trim() }
          : {}),
        ...(typeof body.companyWebsite === "string"
          ? { companyWebsite: body.companyWebsite.trim() }
          : {}),
      },
      create: {
        id: "default",
        accessMode: accessMode ?? "PUBLIC",
        ...(libraryPasscodeHash ? { libraryPasscodeHash } : {}),
      },
    });

    return NextResponse.json({
      settings: {
        accessMode: updated.accessMode,
        enablePdfExport: updated.enablePdfExport,
        companyName: updated.companyName,
        divisionName: updated.divisionName,
        companyAddress: updated.companyAddress,
        companyPhone: updated.companyPhone,
        companyEmail: updated.companyEmail,
        companyWebsite: updated.companyWebsite,
      },
      hasPasscode: Boolean(updated.libraryPasscodeHash),
    });
  } catch (error) {
    console.error("Update settings error:", error);
    return NextResponse.json({ error: "Failed to save settings." }, { status: 500 });
  }
}
