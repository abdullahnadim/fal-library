import { cookies } from "next/headers";
import { prisma } from "./prisma";
import {
  getSessionUser,
  LIBRARY_PASS_COOKIE_NAME,
  verifyLibraryPassToken,
} from "./auth";

export type AccessMode = "PUBLIC" | "PASSWORD" | "AUTHENTICATED";

export interface PublicSettings {
  accessMode: AccessMode;
  enablePdfExport: boolean;
  companyName: string;
  divisionName: string;
  companyAddress: string;
  companyPhone: string;
  companyEmail: string;
  companyWebsite: string;
}

export async function getAppSettings(): Promise<PublicSettings> {
  const existing = await prisma.appSetting.findUnique({
    where: { id: "default" },
  });

  if (existing) {
    return {
      accessMode: (existing.accessMode as AccessMode) || "PUBLIC",
      enablePdfExport: existing.enablePdfExport,
      companyName: existing.companyName,
      divisionName: existing.divisionName,
      companyAddress: existing.companyAddress,
      companyPhone: existing.companyPhone,
      companyEmail: existing.companyEmail,
      companyWebsite: existing.companyWebsite,
    };
  }

  const created = await prisma.appSetting.create({
    data: { id: "default" },
  });

  return {
    accessMode: (created.accessMode as AccessMode) || "PUBLIC",
    enablePdfExport: created.enablePdfExport,
    companyName: created.companyName,
    divisionName: created.divisionName,
    companyAddress: created.companyAddress,
    companyPhone: created.companyPhone,
    companyEmail: created.companyEmail,
    companyWebsite: created.companyWebsite,
  };
}

export async function canAccessLibrary(): Promise<{
  allowed: boolean;
  reason?: "PASSWORD_REQUIRED" | "LOGIN_REQUIRED";
  settings: PublicSettings;
  user: Awaited<ReturnType<typeof getSessionUser>>;
}> {
  const settings = await getAppSettings();
  const user = await getSessionUser();

  if (user?.role === "ADMIN") {
    return { allowed: true, settings, user };
  }

  if (settings.accessMode === "PUBLIC") {
    return { allowed: true, settings, user };
  }

  if (settings.accessMode === "AUTHENTICATED") {
    if (user) {
      return { allowed: true, settings, user };
    }
    return { allowed: false, reason: "LOGIN_REQUIRED", settings, user };
  }

  // PASSWORD mode
  if (user) {
    return { allowed: true, settings, user };
  }

  const cookieStore = await cookies();
  const passToken = cookieStore.get(LIBRARY_PASS_COOKIE_NAME)?.value;
  if (passToken && (await verifyLibraryPassToken(passToken))) {
    return { allowed: true, settings, user };
  }

  return { allowed: false, reason: "PASSWORD_REQUIRED", settings, user };
}
