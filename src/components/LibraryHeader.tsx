"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Home,
  Menu,
  Search,
  Info,
  ShieldCheck,
  LogIn,
  LogOut,
  X,
} from "lucide-react";
import type { PublicSettings } from "@/lib/settings";
import type { SessionPayload } from "@/lib/auth";
import { AboutModal } from "./AboutModal";

interface LibraryHeaderProps {
  settings: PublicSettings;
  user: SessionPayload | null;
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
  onSearchSubmit?: () => void;
  onToggleSidebar?: () => void;
  onResetHome?: () => void;
  showSearchBar?: boolean;
}

export function LibraryHeader({
  settings,
  user,
  searchQuery = "",
  onSearchChange,
  onSearchSubmit,
  onToggleSidebar,
  onResetHome,
  showSearchBar = true,
}: LibraryHeaderProps) {
  const router = useRouter();
  const [aboutOpen, setAboutOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchQuery);

  const effectiveSearch = onSearchChange ? searchQuery : localSearch;

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
    window.location.href = "/library";
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit();
    } else {
      const q = localSearch.trim();
      router.push(q ? `/library?q=${encodeURIComponent(q)}` : "/library");
    }
  }

  return (
    <>
      <header className="no-print sticky top-0 z-30 shadow-sm">
        {/* Corporate Top Bar */}
        <div className="border-b border-[#E5E7EB] bg-white">
          <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
            <Link
              href="/library"
              onClick={onResetHome}
              className="flex items-center gap-3 text-left"
            >
              <img
                src="/brand/fal-logo.png"
                alt="Fashion Asia Limited Logo"
                className="h-11 w-11 shrink-0 object-contain sm:h-12 sm:w-12"
              />
              <div className="hidden sm:block">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  {settings.companyName}
                </p>
                <p className="text-sm font-bold leading-tight text-[#17234B]">
                  {settings.divisionName}
                </p>
              </div>
            </Link>

            <div className="text-center">
              <h1 className="text-base font-bold tracking-tight text-[#17234B] sm:text-xl md:text-2xl">
                Digital Fabric Library
              </h1>
              <p className="hidden text-[11px] text-gray-500 md:block">
                Knit Swatch Archive &amp; Technical Specification System
              </p>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setAboutOpen(true)}
                className="inline-flex items-center gap-1.5 rounded border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#343A40] transition hover:bg-[#F4F5F7]"
              >
                <Info className="h-3.5 w-3.5 text-[#17234B]" />
                <span className="hidden sm:inline">Company Info</span>
              </button>

              {user?.role === "ADMIN" ? (
                <>
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1.5 rounded bg-[#17234B] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#202B55]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Admin Panel</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Sign out"
                    className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-[#F4F5F7]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">Sign Out</span>
                  </button>
                </>
              ) : user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded border border-[#E5E7EB] px-2.5 py-1.5 text-xs font-medium text-[#343A40] hover:bg-[#F4F5F7]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{user.name.split(" ")[0]} (Sign Out)</span>
                </button>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded border border-[#17234B] px-3 py-1.5 text-xs font-medium text-[#17234B] transition hover:bg-[#17234B] hover:text-white"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Login</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Navy Navigation & Search Bar */}
        {showSearchBar && (
          <div className="bg-[#17234B] text-white">
            <div className="mx-auto flex max-w-[1600px] items-center gap-2.5 px-4 py-2.5 sm:px-6">
              <div className="flex items-center gap-1.5">
                <Link
                  href="/library"
                  onClick={onResetHome}
                  aria-label="Library Home"
                  className="inline-flex h-9 w-9 items-center justify-center rounded bg-white/10 text-white transition hover:bg-white/20"
                >
                  <Home className="h-4 w-4" />
                </Link>
                {onToggleSidebar && (
                  <button
                    type="button"
                    onClick={onToggleSidebar}
                    aria-label="Toggle fabric categories"
                    className="inline-flex h-9 items-center gap-1.5 rounded bg-white/10 px-2.5 text-xs font-medium text-white transition hover:bg-white/20"
                  >
                    <Menu className="h-4 w-4" />
                    <span className="hidden sm:inline">Categories</span>
                  </button>
                )}
              </div>

              <form
                onSubmit={handleFormSubmit}
                className="flex flex-1 items-center gap-2"
              >
                <div className="relative flex-1 max-w-2xl">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={effectiveSearch}
                    onChange={(e) => {
                      if (onSearchChange) {
                        onSearchChange(e.target.value);
                      } else {
                        setLocalSearch(e.target.value);
                      }
                    }}
                    placeholder="Search by Ref No (e.g. TIL-6345), composition (53% Cotton), GSM (200 GSM), color, or construction..."
                    className="h-9 w-full rounded border border-transparent bg-white pl-9 pr-8 text-sm text-[#343A40] placeholder-gray-400 focus:border-emerald-400 focus:outline-none"
                  />
                  {effectiveSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        if (onSearchChange) onSearchChange("");
                        else setLocalSearch("");
                      }}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  className="h-9 shrink-0 rounded bg-[#202B55] px-4 text-xs font-semibold uppercase tracking-wide text-white ring-1 ring-white/25 transition hover:bg-white hover:text-[#17234B]"
                >
                  Search
                </button>
              </form>
            </div>
          </div>
        )}
      </header>

      <AboutModal
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        settings={settings}
      />
    </>
  );
}
