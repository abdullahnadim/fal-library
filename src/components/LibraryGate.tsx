"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, ArrowRight } from "lucide-react";
import type { PublicSettings } from "@/lib/settings";

interface LibraryGateProps {
  reason: "PASSWORD_REQUIRED" | "LOGIN_REQUIRED";
  settings: PublicSettings;
}

export function LibraryGate({ reason, settings }: LibraryGateProps) {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/library/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid passcode");
      } else {
        router.refresh();
      }
    } catch {
      setError("Network error while verifying passcode.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F5F7] px-4">
      <div className="w-full max-w-md rounded-md border border-[#E5E7EB] bg-white p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <img
            src="/brand/fal-logo.png"
            alt="Fashion Asia Limited Logo"
            className="mb-3 h-16 w-16 object-contain"
          />
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            {settings.companyName}
          </p>
          <h1 className="mt-1 text-xl font-bold text-[#17234B]">
            {settings.divisionName} — Digital Library
          </h1>
        </div>

        {reason === "PASSWORD_REQUIRED" ? (
          <form onSubmit={handleUnlock} className="space-y-4">
            <div className="flex items-start gap-2.5 rounded border border-[#E5E7EB] bg-[#F4F5F7] p-3 text-xs text-gray-600">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#17234B]" />
              <span>
                This B2B fabric library is passcode-protected. Enter the buyer access code provided
                by your Northern Tosrifa Group merchandiser.
              </span>
            </div>

            <div>
              <label
                htmlFor="library-passcode"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-600"
              >
                Access Passcode
              </label>
              <input
                id="library-passcode"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                required
                placeholder="Enter library passcode"
                className="h-10 w-full rounded border border-[#E5E7EB] px-3 text-sm focus:border-[#17234B] focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex h-10 w-full items-center justify-center gap-2 rounded bg-[#17234B] text-sm font-semibold text-white transition hover:bg-[#202B55] disabled:opacity-60"
            >
              <span>{loading ? "Verifying..." : "Enter Digital Library"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <div className="space-y-4 text-center">
            <div className="flex items-start gap-2.5 rounded border border-[#E5E7EB] bg-[#F4F5F7] p-3 text-left text-xs text-gray-600">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#17234B]" />
              <span>
                Authenticated buyer or staff access is required to view the Digital Fabric Library.
              </span>
            </div>
            <Link
              href="/login?next=/library"
              className="flex h-10 w-full items-center justify-center gap-2 rounded bg-[#17234B] text-sm font-semibold text-white transition hover:bg-[#202B55]"
            >
              <span>Sign In to Continue</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        <div className="mt-6 border-t border-[#E5E7EB] pt-4 text-center text-xs text-gray-500">
          Authorized staff?{" "}
          <Link href="/login" className="font-medium text-[#17234B] hover:underline">
            Admin Login
          </Link>
        </div>
      </div>
    </div>
  );
}
