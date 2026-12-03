import { prisma } from "@/lib/prisma";
import { getAppSettings } from "@/lib/settings";
import { AdminSettingsClient } from "@/components/AdminSettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const [settings, row] = await Promise.all([
    getAppSettings(),
    prisma.appSetting.findUnique({ where: { id: "default" } }),
  ]);

  return (
    <AdminSettingsClient
      initialSettings={settings}
      hasPasscode={Boolean(row?.libraryPasscodeHash)}
    />
  );
}
