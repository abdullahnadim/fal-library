"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Layers,
  PlusCircle,
  Tags,
  FileSpreadsheet,
  Settings,
  ExternalLink,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import type { SessionPayload } from "@/lib/auth";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/fabrics", label: "Fabrics", icon: Layers, exact: true },
  { href: "/admin/fabrics/new", label: "Add Fabric", icon: PlusCircle, exact: true },
  { href: "/admin/categories", label: "Categories", icon: Tags, exact: true },
  { href: "/admin/import", label: "Bulk Import", icon: FileSpreadsheet, exact: true },
  { href: "/admin/settings", label: "Access & Settings", icon: Settings, exact: true },
];

export function AdminShell({
  user,
  children,
}: {
  user: SessionPayload;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const navContent = (
    <div className="flex h-full flex-col bg-[#17234B] text-white">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
        <Link href="/admin" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded bg-white p-1">
            <img
              src="/brand/fal-logo.png"
              alt="FAL Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-white/60">
              NTG Admin Console
            </p>
            <p className="text-sm font-bold leading-tight">Digital Library</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="rounded p-1 text-white/70 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileNavOpen(false)}
              className={`flex items-center gap-2.5 rounded px-3 py-2.5 text-xs font-medium transition ${
                active
                  ? "bg-white text-[#17234B] font-semibold"
                  : "text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-white/10 p-3 text-xs">
        <Link
          href="/library"
          className="flex items-center justify-between rounded bg-white/10 px-3 py-2 font-medium text-white hover:bg-white/20"
        >
          <span>View Client Library</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>

        <div className="rounded bg-[#202B55] px-3 py-2">
          <p className="truncate font-semibold text-white">{user.name}</p>
          <p className="truncate text-[11px] text-white/65">{user.email}</p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-2 rounded px-3 py-2 font-medium text-white/80 hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F5F7]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 shadow-xl">{navContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-[#E5E7EB] bg-white px-4 py-3 sm:px-6 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="inline-flex items-center gap-2 rounded border border-[#E5E7EB] px-2.5 py-1.5 text-xs font-semibold text-[#17234B]"
          >
            <Menu className="h-4 w-4" />
            <span>Menu</span>
          </button>
          <span className="text-sm font-bold text-[#17234B]">FAL Digital Library Admin</span>
          <Link href="/library" className="text-xs font-medium text-[#17234B] hover:underline">
            Library
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
