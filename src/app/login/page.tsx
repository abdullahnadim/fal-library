"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { LogIn, ArrowLeft, Shield } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/setup")
      .then((r) => r.json())
      .then((data) => {
        if (data?.needsSetup) {
          router.replace("/setup");
        }
      })
      .catch(() => {});
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }

      if (nextUrl && nextUrl.startsWith("/")) {
        router.push(nextUrl);
      } else if (data.user?.role === "ADMIN") {
        router.push("/admin");
      } else {
        router.push("/library");
      }
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F5F7] px-4 py-10">
      <div className="w-full max-w-md rounded-md border border-[#E5E7EB] bg-white p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <img
            src="/brand/fal-logo.png"
            alt="Fashion Asia Limited Logo"
            className="mb-3 h-16 w-16 object-contain"
          />
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            Northern Tosrifa Group
          </p>
          <h1 className="mt-1 text-xl font-bold text-[#17234B]">
            Digital Library Sign In
          </h1>
          <p className="mt-1 text-xs text-gray-500">
            Authorized merchandisers, administrators &amp; registered buyers
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-600"
            >
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@ntg.com.bd"
              className="h-10 w-full rounded border border-[#E5E7EB] px-3 text-sm focus:border-[#17234B] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-600"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="h-10 w-full rounded border border-[#E5E7EB] px-3 text-sm focus:border-[#17234B] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex h-10 w-full items-center justify-center gap-2 rounded bg-[#17234B] text-sm font-semibold text-white transition hover:bg-[#202B55] disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            <span>{loading ? "Signing In..." : "Sign In"}</span>
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-[#E5E7EB] pt-4 text-xs text-gray-500">
          <Link
            href="/library"
            className="inline-flex items-center gap-1 font-medium text-[#17234B] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Catalog</span>
          </Link>
          <span className="inline-flex items-center gap-1 text-gray-400">
            <Shield className="h-3.5 w-3.5" />
            <span>Role-Protected</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F4F5F7]" />}>
      <LoginForm />
    </Suspense>
  );
}
