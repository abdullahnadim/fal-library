"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Shield, Building2, CheckCircle2 } from "lucide-react";
import type { PublicSettings } from "@/lib/settings";

export function AdminSettingsClient({
  initialSettings,
  hasPasscode,
}: {
  initialSettings: PublicSettings;
  hasPasscode: boolean;
}) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [newPasscode, setNewPasscode] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...settings,
          newPasscode: newPasscode.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save settings.");
        return;
      }
      setSettings(data.settings);
      setNewPasscode("");
      setMessage("Access control & corporate settings saved.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#17234B]">Access Control &amp; Settings</h1>
          <p className="mt-0.5 text-xs text-gray-500">
            Configure buyer visibility modes, PDF spec export, and corporate contact details.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded bg-[#17234B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#202B55] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? "Saving..." : "Save Settings"}</span>
        </button>
      </div>

      {message && (
        <div className="flex items-center gap-2 rounded border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{message}</span>
        </div>
      )}
      {error && (
        <div className="rounded border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Client Access Control */}
      <section className="rounded-md border border-[#E5E7EB] bg-white p-5">
        <div className="mb-4 flex items-center gap-2 border-b border-[#E5E7EB] pb-2">
          <Shield className="h-4 w-4 text-[#17234B]" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#17234B]">
            Client Library Access Mode
          </h2>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {(
            [
              {
                value: "PUBLIC",
                title: "Public Read-Only Catalog",
                desc: "Any international buyer with the link can browse published fabrics.",
              },
              {
                value: "PASSWORD",
                title: "Passcode-Protected Library",
                desc: "Buyers must enter a shared access passcode before browsing.",
              },
              {
                value: "AUTHENTICATED",
                title: "Authenticated Accounts Only",
                desc: "Buyers must sign in with an active Client or Admin account.",
              },
            ] as const
          ).map((opt) => (
            <label
              key={opt.value}
              className={`cursor-pointer rounded border p-3.5 text-xs transition ${
                settings.accessMode === opt.value
                  ? "border-[#17234B] bg-[#F4F5F7] ring-1 ring-[#17234B]"
                  : "border-[#E5E7EB] bg-white hover:bg-gray-50"
              }`}
            >
              <div className="flex items-center gap-2">
                <input
                  type="radio"
                  name="accessMode"
                  checked={settings.accessMode === opt.value}
                  onChange={() =>
                    setSettings((prev) => ({ ...prev, accessMode: opt.value }))
                  }
                />
                <span className="font-bold text-[#17234B]">{opt.title}</span>
              </div>
              <p className="mt-1.5 text-gray-600">{opt.desc}</p>
            </label>
          ))}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              {hasPasscode
                ? "Update Shared Library Passcode (leave blank to keep current)"
                : "Set Shared Library Passcode"}
            </label>
            <input
              type="password"
              value={newPasscode}
              onChange={(e) => setNewPasscode(e.target.value)}
              placeholder="Enter new client passcode"
              className="h-9 w-full rounded border border-[#E5E7EB] px-3 text-xs focus:border-[#17234B] focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 self-end rounded border border-[#E5E7EB] bg-[#F4F5F7] px-3 py-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={settings.enablePdfExport}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, enablePdfExport: e.target.checked }))
              }
            />
            <span>Allow buyers to download Specification Sheet PDFs</span>
          </label>
        </div>
      </section>

      {/* Corporate Info */}
      <section className="rounded-md border border-[#E5E7EB] bg-white p-5">
        <div className="mb-4 flex items-center gap-2 border-b border-[#E5E7EB] pb-2">
          <Building2 className="h-4 w-4 text-[#17234B]" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#17234B]">
            Company Information (Shown on About Modal &amp; PDF Spec Sheets)
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Parent Group Name
            </label>
            <input
              type="text"
              value={settings.companyName}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, companyName: e.target.value }))
              }
              className="h-9 w-full rounded border border-[#E5E7EB] px-3 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Division / Unit Name
            </label>
            <input
              type="text"
              value={settings.divisionName}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, divisionName: e.target.value }))
              }
              className="h-9 w-full rounded border border-[#E5E7EB] px-3 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Corporate Office Address
            </label>
            <input
              type="text"
              value={settings.companyAddress}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, companyAddress: e.target.value }))
              }
              className="h-9 w-full rounded border border-[#E5E7EB] px-3 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">Phone</label>
            <input
              type="text"
              value={settings.companyPhone}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, companyPhone: e.target.value }))
              }
              className="h-9 w-full rounded border border-[#E5E7EB] px-3 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">Email</label>
            <input
              type="email"
              value={settings.companyEmail}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, companyEmail: e.target.value }))
              }
              className="h-9 w-full rounded border border-[#E5E7EB] px-3 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">Website</label>
            <input
              type="text"
              value={settings.companyWebsite}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, companyWebsite: e.target.value }))
              }
              className="h-9 w-full rounded border border-[#E5E7EB] px-3 text-xs"
            />
          </div>
        </div>
      </section>
    </form>
  );
}
