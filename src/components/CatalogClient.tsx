"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  SlidersHorizontal,
  LayoutGrid,
  List,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Layers,
  Tag,
} from "lucide-react";
import type { PublicSettings } from "@/lib/settings";
import type { SessionPayload } from "@/lib/auth";
import type { AvailableFilterOptions, CatalogFabricItem } from "@/lib/catalog";
import { LibraryHeader } from "./LibraryHeader";
import { QuickViewModal } from "./QuickViewModal";

export interface CategorySummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  fabricCount: number;
}

interface CatalogClientProps {
  settings: PublicSettings;
  user: SessionPayload | null;
  initialCategories: CategorySummary[];
  initialCatalog: {
    items: CatalogFabricItem[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    filterOptions: AvailableFilterOptions;
  };
  initialQuery: {
    q: string;
    category: string;
    construction: string;
    composition: string;
    color: string;
    yarnCount: string;
    finishedWidth: string;
    diameter: string;
    gauge: string;
    minGsm: string;
    maxGsm: string;
    page: number;
  };
}

export function CatalogClient({
  settings,
  user,
  initialCategories,
  initialCatalog,
  initialQuery,
}: CatalogClientProps) {
  const [sidebarOpenDesktop, setSidebarOpenDesktop] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const [q, setQ] = useState(initialQuery.q);
  const [category, setCategory] = useState(initialQuery.category);
  const [construction, setConstruction] = useState(initialQuery.construction);
  const [composition, setComposition] = useState(initialQuery.composition);
  const [color, setColor] = useState(initialQuery.color);
  const [yarnCount, setYarnCount] = useState(initialQuery.yarnCount);
  const [finishedWidth, setFinishedWidth] = useState(initialQuery.finishedWidth);
  const [diameter, setDiameter] = useState(initialQuery.diameter);
  const [gauge, setGauge] = useState(initialQuery.gauge);
  const [minGsm, setMinGsm] = useState(initialQuery.minGsm);
  const [maxGsm, setMaxGsm] = useState(initialQuery.maxGsm);
  const [page, setPage] = useState(initialQuery.page);

  const [catalog, setCatalog] = useState(initialCatalog);
  const [loading, setLoading] = useState(false);
  const [quickViewFabric, setQuickViewFabric] = useState<CatalogFabricItem | null>(null);

  const fetchCatalog = useCallback(
    async (overrides?: Partial<typeof initialQuery>) => {
      const next = {
        q: overrides?.q ?? q,
        category: overrides?.category ?? category,
        construction: overrides?.construction ?? construction,
        composition: overrides?.composition ?? composition,
        color: overrides?.color ?? color,
        yarnCount: overrides?.yarnCount ?? yarnCount,
        finishedWidth: overrides?.finishedWidth ?? finishedWidth,
        diameter: overrides?.diameter ?? diameter,
        gauge: overrides?.gauge ?? gauge,
        minGsm: overrides?.minGsm ?? minGsm,
        maxGsm: overrides?.maxGsm ?? maxGsm,
        page: overrides?.page ?? page,
      };

      const params = new URLSearchParams();
      if (next.q.trim()) params.set("q", next.q.trim());
      if (next.category) params.set("category", next.category);
      if (next.construction) params.set("construction", next.construction);
      if (next.composition) params.set("composition", next.composition);
      if (next.color) params.set("color", next.color);
      if (next.yarnCount) params.set("yarnCount", next.yarnCount);
      if (next.finishedWidth) params.set("finishedWidth", next.finishedWidth);
      if (next.diameter) params.set("diameter", next.diameter);
      if (next.gauge) params.set("gauge", next.gauge);
      if (next.minGsm) params.set("minGsm", next.minGsm);
      if (next.maxGsm) params.set("maxGsm", next.maxGsm);
      if (next.page > 1) params.set("page", String(next.page));

      const urlQuery = params.toString();
      window.history.replaceState(null, "", urlQuery ? `/library?${urlQuery}` : "/library");

      setLoading(true);
      try {
        const res = await fetch(`/api/library/fabrics?${params.toString()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          setCatalog(data);
        }
      } finally {
        setLoading(false);
      }
    },
    [
      q,
      category,
      construction,
      composition,
      color,
      yarnCount,
      finishedWidth,
      diameter,
      gauge,
      minGsm,
      maxGsm,
      page,
    ]
  );

  // Debounced instant search when typing
  useEffect(() => {
    const timer = setTimeout(() => {
      if (
        q !== initialQuery.q ||
        category !== initialQuery.category ||
        construction !== initialQuery.construction ||
        composition !== initialQuery.composition ||
        color !== initialQuery.color ||
        yarnCount !== initialQuery.yarnCount ||
        finishedWidth !== initialQuery.finishedWidth ||
        diameter !== initialQuery.diameter ||
        gauge !== initialQuery.gauge ||
        minGsm !== initialQuery.minGsm ||
        maxGsm !== initialQuery.maxGsm ||
        page !== initialQuery.page
      ) {
        fetchCatalog();
      }
    }, 220);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    q,
    category,
    construction,
    composition,
    color,
    yarnCount,
    finishedWidth,
    diameter,
    gauge,
    minGsm,
    maxGsm,
    page,
  ]);

  function handleResetAll() {
    setQ("");
    setCategory("");
    setConstruction("");
    setComposition("");
    setColor("");
    setYarnCount("");
    setFinishedWidth("");
    setDiameter("");
    setGauge("");
    setMinGsm("");
    setMaxGsm("");
    setPage(1);
    fetchCatalog({
      q: "",
      category: "",
      construction: "",
      composition: "",
      color: "",
      yarnCount: "",
      finishedWidth: "",
      diameter: "",
      gauge: "",
      minGsm: "",
      maxGsm: "",
      page: 1,
    });
  }

  function handleSelectCategory(slug: string) {
    setCategory(slug);
    setPage(1);
    setMobileDrawerOpen(false);
  }

  const activeFilterCount = [
    category,
    construction,
    composition,
    color,
    yarnCount,
    finishedWidth,
    diameter,
    gauge,
    minGsm,
    maxGsm,
  ].filter(Boolean).length;

  const totalAllPublished = initialCategories.reduce(
    (acc, c) => acc + c.fabricCount,
    0
  );

  const activeCategoryObj = initialCategories.find((c) => c.slug === category);

  const { filterOptions } = catalog;
  const hasAnyAdvancedFilters =
    filterOptions.constructions.length > 0 ||
    filterOptions.compositions.length > 0 ||
    filterOptions.colors.length > 0 ||
    filterOptions.yarnCounts.length > 0 ||
    filterOptions.finishedWidths.length > 0 ||
    filterOptions.diameters.length > 0 ||
    filterOptions.gauges.length > 0 ||
    filterOptions.gsmMin !== null;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-3">
        <div className="flex items-center gap-2">
          <Tag className="h-4 w-4 text-[#17234B]" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#17234B]">
            Fabric Categories
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(false)}
          className="rounded p-1 text-gray-400 hover:text-gray-700 lg:hidden"
          aria-label="Close categories drawer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="sidebar-scroll flex-1 space-y-1 overflow-y-auto p-3" aria-label="Fabric categories">
        <button
          type="button"
          onClick={() => handleSelectCategory("")}
          className={`flex w-full items-center justify-between rounded border px-3 py-2.5 text-left text-xs font-semibold transition ${
            category === ""
              ? "border-[#17234B] bg-[#17234B] text-white"
              : "border-[#E5E7EB] bg-white text-[#343A40] hover:bg-[#F4F5F7]"
          }`}
        >
          <span>ALL FABRICS</span>
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-mono ${
              category === "" ? "bg-white/20 text-white" : "bg-[#F4F5F7] text-gray-600"
            }`}
          >
            {catalog.total && !category && !q && activeFilterCount === 0
              ? catalog.total
              : totalAllPublished > 0
              ? "View All"
              : 0}
          </span>
        </button>

        {initialCategories.map((cat, idx) => {
          const isActive = category === cat.slug;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelectCategory(cat.slug)}
              className={`flex w-full items-center justify-between gap-2 rounded border px-3 py-2.5 text-left text-xs font-medium transition ${
                isActive
                  ? "border-[#17234B] bg-[#17234B] text-white"
                  : "border-[#E5E7EB] bg-white text-[#343A40] hover:bg-[#F4F5F7]"
              }`}
            >
              <span className="truncate">
                <span className={`mr-1.5 font-mono text-[10px] ${isActive ? "text-white/70" : "text-gray-400"}`}>
                  {String(idx + 1).padStart(2, "0")}.
                </span>
                {cat.name}
              </span>
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  isActive ? "bg-white/20 text-white" : "bg-[#F4F5F7] text-gray-600"
                }`}
              >
                {cat.fabricCount}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#343A40]">
      <LibraryHeader
        settings={settings}
        user={user}
        searchQuery={q}
        onSearchChange={(val) => {
          setQ(val);
          setPage(1);
        }}
        onSearchSubmit={() => {
          setPage(1);
          fetchCatalog({ page: 1 });
        }}
        onToggleSidebar={() => {
          if (window.innerWidth < 1024) {
            setMobileDrawerOpen((prev) => !prev);
          } else {
            setSidebarOpenDesktop((prev) => !prev);
          }
        }}
        onResetHome={handleResetAll}
      />

      {/* Mobile Sidebar Slide-Out Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-[#E5E7EB] bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="mx-auto flex max-w-[1600px]">
        {/* Desktop Independent Scroll Sidebar */}
        {sidebarOpenDesktop && (
          <aside className="hidden w-64 shrink-0 border-r border-[#E5E7EB] bg-white lg:sticky lg:top-[105px] lg:block lg:h-[calc(100vh-105px)] xl:w-72">
            {sidebarContent}
          </aside>
        )}

        {/* Main Catalog Workspace */}
        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6">
          {/* Toolbar: Context + Filters + View Mode */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E5E7EB] bg-white px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-[#17234B] sm:text-base">
                {activeCategoryObj ? activeCategoryObj.name : "All Available Fabrics"}
              </h2>
              <span className="rounded bg-[#F4F5F7] px-2 py-0.5 font-mono text-xs font-semibold text-[#17234B]">
                {catalog.total} {catalog.total === 1 ? "record" : "records"}
              </span>
              {loading && (
                <span className="text-xs font-medium text-gray-500">Updating...</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasAnyAdvancedFilters && (
                <button
                  type="button"
                  onClick={() => setFiltersOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold transition ${
                    filtersOpen || activeFilterCount > 0
                      ? "border-[#17234B] bg-[#17234B] text-white"
                      : "border-[#E5E7EB] bg-white text-[#343A40] hover:bg-[#F4F5F7]"
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Technical Filters</span>
                  {activeFilterCount > 0 && (
                    <span className="rounded bg-white/20 px-1.5 text-[10px]">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
              )}

              {(q || activeFilterCount > 0) && (
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-[#F4F5F7]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Clear All</span>
                </button>
              )}

              <div className="flex overflow-hidden rounded border border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-label="Grid view"
                  className={`p-1.5 ${
                    viewMode === "grid"
                      ? "bg-[#17234B] text-white"
                      : "bg-white text-gray-600 hover:bg-[#F4F5F7]"
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  aria-label="Compact list view"
                  className={`p-1.5 ${
                    viewMode === "list"
                      ? "bg-[#17234B] text-white"
                      : "bg-white text-gray-600 hover:bg-[#F4F5F7]"
                  }`}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Dynamic Advanced Technical Filters Panel */}
          {filtersOpen && hasAnyAdvancedFilters && (
            <div className="mb-5 rounded-md border border-[#E5E7EB] bg-white p-4">
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {filterOptions.constructions.length > 0 && (
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      Construction
                    </label>
                    <select
                      value={construction}
                      onChange={(e) => {
                        setConstruction(e.target.value);
                        setPage(1);
                      }}
                      className="h-9 w-full rounded border border-[#E5E7EB] bg-white px-2.5 text-xs focus:border-[#17234B] focus:outline-none"
                    >
                      <option value="">All Constructions</option>
                      {filterOptions.constructions.map((val) => (
                        <option key={val} value={val}>
                          {val}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {filterOptions.compositions.length > 0 && (
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      Composition
                    </label>
                    <select
                      value={composition}
                      onChange={(e) => {
                        setComposition(e.target.value);
                        setPage(1);
                      }}
                      className="h-9 w-full rounded border border-[#E5E7EB] bg-white px-2.5 text-xs focus:border-[#17234B] focus:outline-none"
                    >
                      <option value="">All Compositions</option>
                      {filterOptions.compositions.map((val) => (
                        <option key={val} value={val}>
                          {val}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {filterOptions.colors.length > 0 && (
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      Color
                    </label>
                    <select
                      value={color}
                      onChange={(e) => {
                        setColor(e.target.value);
                        setPage(1);
                      }}
                      className="h-9 w-full rounded border border-[#E5E7EB] bg-white px-2.5 text-xs focus:border-[#17234B] focus:outline-none"
                    >
                      <option value="">All Colors</option>
                      {filterOptions.colors.map((val) => (
                        <option key={val} value={val}>
                          {val}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {filterOptions.gsmMin !== null && filterOptions.gsmMax !== null && (
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      GSM Range ({filterOptions.gsmMin}–{filterOptions.gsmMax})
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        value={minGsm}
                        onChange={(e) => {
                          setMinGsm(e.target.value);
                          setPage(1);
                        }}
                        placeholder="Min"
                        className="h-9 w-full rounded border border-[#E5E7EB] px-2 text-xs focus:border-[#17234B] focus:outline-none"
                      />
                      <span className="text-xs text-gray-400">–</span>
                      <input
                        type="number"
                        value={maxGsm}
                        onChange={(e) => {
                          setMaxGsm(e.target.value);
                          setPage(1);
                        }}
                        placeholder="Max"
                        className="h-9 w-full rounded border border-[#E5E7EB] px-2 text-xs focus:border-[#17234B] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {filterOptions.yarnCounts.length > 0 && (
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      Yarn Count
                    </label>
                    <select
                      value={yarnCount}
                      onChange={(e) => {
                        setYarnCount(e.target.value);
                        setPage(1);
                      }}
                      className="h-9 w-full rounded border border-[#E5E7EB] bg-white px-2.5 text-xs focus:border-[#17234B] focus:outline-none"
                    >
                      <option value="">All Yarn Counts</option>
                      {filterOptions.yarnCounts.map((val) => (
                        <option key={val} value={val}>
                          {val}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {filterOptions.finishedWidths.length > 0 && (
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      Finished Width
                    </label>
                    <select
                      value={finishedWidth}
                      onChange={(e) => {
                        setFinishedWidth(e.target.value);
                        setPage(1);
                      }}
                      className="h-9 w-full rounded border border-[#E5E7EB] bg-white px-2.5 text-xs focus:border-[#17234B] focus:outline-none"
                    >
                      <option value="">All Widths</option>
                      {filterOptions.finishedWidths.map((val) => (
                        <option key={val} value={val}>
                          {val}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {filterOptions.diameters.length > 0 && (
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      Machine Diameter
                    </label>
                    <select
                      value={diameter}
                      onChange={(e) => {
                        setDiameter(e.target.value);
                        setPage(1);
                      }}
                      className="h-9 w-full rounded border border-[#E5E7EB] bg-white px-2.5 text-xs focus:border-[#17234B] focus:outline-none"
                    >
                      <option value="">All Diameters</option>
                      {filterOptions.diameters.map((val) => (
                        <option key={val} value={val}>
                          Dia {val}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {filterOptions.gauges.length > 0 && (
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      Machine Gauge
                    </label>
                    <select
                      value={gauge}
                      onChange={(e) => {
                        setGauge(e.target.value);
                        setPage(1);
                      }}
                      className="h-9 w-full rounded border border-[#E5E7EB] bg-white px-2.5 text-xs focus:border-[#17234B] focus:outline-none"
                    >
                      <option value="">All Gauges</option>
                      {filterOptions.gauges.map((val) => (
                        <option key={val} value={val}>
                          Gauge {val}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Empty State */}
          {catalog.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-md border border-[#E5E7EB] bg-white px-6 py-16 text-center">
              <Layers className="mb-3 h-10 w-10 text-gray-300" />
              <h3 className="text-base font-semibold text-[#17234B]">
                No matching fabric records found
              </h3>
              <p className="mt-1 max-w-md text-xs text-gray-500">
                Try adjusting your reference number, GSM range, or technical filter selections.
              </p>
              {(q || activeFilterCount > 0) && (
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="mt-4 inline-flex items-center gap-1.5 rounded bg-[#17234B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#202B55]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Search &amp; Filters</span>
                </button>
              )}
            </div>
          ) : viewMode === "grid" ? (
            /* Responsive Fabric Grid */
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {catalog.items.map((fabric) => {
                const primaryImage = fabric.images[0];
                const primaryCat =
                  fabric.categories.find((c) => c.isPrimary)?.category.name ||
                  fabric.categories[0]?.category.name;

                return (
                  <article
                    key={fabric.id}
                    className="group flex flex-col overflow-hidden rounded-md border border-[#E5E7EB] bg-white transition hover:border-[#17234B]/40 hover:shadow-md"
                  >
                    <Link
                      href={`/library/fabric/${encodeURIComponent(fabric.slug)}`}
                      className="flex flex-1 flex-col"
                    >
                      {/* Top Category Header Strip */}
                      <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] bg-[#FAFAFB] px-3.5 py-2">
                        <span className="truncate text-[11px] font-semibold uppercase tracking-wide text-[#17234B]">
                          {primaryCat || "Fabric Record"}
                        </span>
                        {fabric.isDemo && (
                          <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            DEMO
                          </span>
                        )}
                      </div>

                      {/* Consistent Uncropped Image Container */}
                      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#E5E7EB] bg-[#F8F9FA]">
                        {primaryImage ? (
                          <img
                            src={primaryImage.imageUrl}
                            alt={primaryImage.altText || fabric.fabricName}
                            className="h-full w-full object-contain p-1.5 transition-transform duration-200 group-hover:scale-[1.02]"
                          />
                        ) : (
                          <div className="flex h-full flex-col items-center justify-center gap-1.5 text-xs text-gray-400">
                            <Layers className="h-7 w-7" />
                            <span>No Photograph</span>
                          </div>
                        )}
                      </div>

                      {/* Technical Metadata */}
                      <div className="flex flex-1 flex-col justify-between p-3.5 text-xs">
                        <div className="space-y-1.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-[#17234B]">
                              {fabric.referenceNumber}
                            </span>
                            {fabric.gsm !== null && (
                              <span className="shrink-0 rounded bg-[#F4F5F7] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#343A40]">
                                {fabric.gsm} GSM
                              </span>
                            )}
                          </div>

                          <h3 className="line-clamp-1 text-sm font-semibold text-[#343A40] group-hover:text-[#17234B]">
                            {fabric.fabricName}
                          </h3>

                          <dl className="space-y-1 pt-1 text-[11px] text-gray-600">
                            {fabric.fabricComposition && (
                              <div className="flex gap-1.5">
                                <dt className="shrink-0 font-semibold text-gray-500">Comp:</dt>
                                <dd className="line-clamp-1">{fabric.fabricComposition}</dd>
                              </div>
                            )}
                            {fabric.fabricConstruction && (
                              <div className="flex gap-1.5">
                                <dt className="shrink-0 font-semibold text-gray-500">Const:</dt>
                                <dd className="line-clamp-1">{fabric.fabricConstruction}</dd>
                              </div>
                            )}
                            {fabric.color && (
                              <div className="flex gap-1.5">
                                <dt className="shrink-0 font-semibold text-gray-500">Color:</dt>
                                <dd className="line-clamp-1">{fabric.color}</dd>
                              </div>
                            )}
                          </dl>
                        </div>
                      </div>
                    </Link>

                    {/* Footer Action Row */}
                    <div className="flex items-center justify-between border-t border-[#E5E7EB] bg-[#FAFAFB] px-3.5 py-2">
                      <Link
                        href={`/library/fabric/${encodeURIComponent(fabric.slug)}`}
                        className="text-xs font-semibold text-[#17234B] hover:underline"
                      >
                        View Details →
                      </Link>
                      <button
                        type="button"
                        onClick={() => setQuickViewFabric(fabric)}
                        className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2 py-1 text-[11px] font-medium text-[#343A40] hover:bg-[#F4F5F7]"
                      >
                        <Eye className="h-3 w-3" />
                        <span>Quick View</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* Compact List View */
            <div className="overflow-x-auto rounded-md border border-[#E5E7EB] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E5E7EB] bg-[#F4F5F7] text-[11px] font-semibold uppercase tracking-wide text-gray-600">
                  <tr>
                    <th className="px-3 py-2.5">Swatch</th>
                    <th className="px-3 py-2.5">Ref No.</th>
                    <th className="px-3 py-2.5">Fabric Name</th>
                    <th className="px-3 py-2.5">Category</th>
                    <th className="px-3 py-2.5">Composition</th>
                    <th className="px-3 py-2.5">GSM</th>
                    <th className="px-3 py-2.5">Color</th>
                    <th className="px-3 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {catalog.items.map((fabric) => {
                    const primaryImage = fabric.images[0];
                    const primaryCat =
                      fabric.categories.find((c) => c.isPrimary)?.category.name ||
                      fabric.categories[0]?.category.name ||
                      "—";
                    return (
                      <tr key={fabric.id} className="hover:bg-[#FAFAFB]">
                        <td className="px-3 py-2">
                          <Link
                            href={`/library/fabric/${encodeURIComponent(fabric.slug)}`}
                            className="block h-12 w-16 overflow-hidden rounded border border-[#E5E7EB] bg-[#F8F9FA]"
                          >
                            {primaryImage ? (
                              <img
                                src={primaryImage.imageUrl}
                                alt={fabric.fabricName}
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-gray-300">
                                <Layers className="h-4 w-4" />
                              </div>
                            )}
                          </Link>
                        </td>
                        <td className="px-3 py-2 font-mono font-semibold text-[#17234B]">
                          <Link href={`/library/fabric/${encodeURIComponent(fabric.slug)}`}>
                            {fabric.referenceNumber}
                          </Link>
                        </td>
                        <td className="px-3 py-2 font-medium text-[#343A40]">
                          <Link
                            href={`/library/fabric/${encodeURIComponent(fabric.slug)}`}
                            className="hover:text-[#17234B] hover:underline"
                          >
                            {fabric.fabricName}
                          </Link>
                          {fabric.isDemo && (
                            <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              DEMO
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-gray-600">{primaryCat}</td>
                        <td className="px-3 py-2 text-gray-600">
                          {fabric.fabricComposition || "—"}
                        </td>
                        <td className="px-3 py-2 font-mono">
                          {fabric.gsmText || (fabric.gsm ? `${fabric.gsm}` : "—")}
                        </td>
                        <td className="px-3 py-2">{fabric.color || "—"}</td>
                        <td className="px-3 py-2 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setQuickViewFabric(fabric)}
                              className="rounded border border-[#E5E7EB] px-2 py-1 text-[11px] font-medium hover:bg-[#F4F5F7]"
                            >
                              Quick View
                            </button>
                            <Link
                              href={`/library/fabric/${encodeURIComponent(fabric.slug)}`}
                              className="rounded bg-[#17234B] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#202B55]"
                            >
                              Details
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {catalog.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between rounded-md border border-[#E5E7EB] bg-white px-4 py-3 text-xs">
              <p className="text-gray-600">
                Page <span className="font-semibold text-[#17234B]">{catalog.page}</span> of{" "}
                <span className="font-semibold text-[#17234B]">{catalog.totalPages}</span> (
                {catalog.total} total)
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={catalog.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] px-2.5 py-1.5 font-medium text-[#343A40] hover:bg-[#F4F5F7] disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={catalog.page >= catalog.totalPages}
                  onClick={() => setPage((p) => Math.min(catalog.totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] px-2.5 py-1.5 font-medium text-[#343A40] hover:bg-[#F4F5F7] disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      <QuickViewModal
        fabric={quickViewFabric}
        enablePdfExport={settings.enablePdfExport}
        onClose={() => setQuickViewFabric(null)}
      />
    </div>
  );
}
