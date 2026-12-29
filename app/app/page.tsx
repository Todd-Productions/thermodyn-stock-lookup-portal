"use client";

import { useMemo, useState } from "react";
import { AccessGate } from "./_components/access-gate";
import { FilterSheet } from "./_components/filter-sheet";
import { FilterSidebar } from "./_components/filter-sidebar";
import { MaterialChips } from "./_components/material-chips";
import { SiteHeader } from "./_components/site-header";
import { StockFooter } from "./_components/stock-footer";
import { StockTable } from "./_components/stock-table";
import { useAccessContext } from "./_lib/access-context";
import { MATERIALS_ORDER, MOCK_ITEMS, SHOP } from "./_lib/mock-data";
import { Location, StockItem } from "./_lib/types";
import { parseMeasurement } from "./_lib/format";

export default function Home() {
  return (
    <AccessGate>
      <StockPage />
    </AccessGate>
  );
}

function StockPage() {
  const { adminEmail, unreadCount, signOut } = useAccessContext();
  const [search, setSearch] = useState("");
  const [material, setMaterial] = useState("");
  const [thickness, setThickness] = useState("");
  const [width, setWidth] = useState("");
  const [durometer, setDurometer] = useState("");
  const [location, setLocation] = useState<Location>("");
  const [inStockOnly, setInStockOnly] = useState(true);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  function availability(item: StockItem) {
    if (location === "tx") return item.texas;
    if (location === "oh") return item.ohio;
    return item.texas + item.ohio;
  }

  const pool = useMemo(
    () => MOCK_ITEMS.filter((i) => !inStockOnly || availability(i) > 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [inStockOnly, location]
  );

  const materialsWithCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of pool) counts.set(item.material, (counts.get(item.material) ?? 0) + 1);
    return MATERIALS_ORDER.filter((m) => counts.has(m)).map((m) => ({
      name: m,
      count: counts.get(m)!,
    }));
  }, [pool]);

  const subset = useMemo(
    () => pool.filter((i) => !material || i.material === material),
    [pool, material]
  );

  function distinctSorted(values: string[]) {
    return [...new Set(values.filter(Boolean))].sort(
      (a, b) => parseMeasurement(a) - parseMeasurement(b)
    );
  }

  const thicknessOptions = useMemo(() => distinctSorted(subset.map((i) => i.thickness)), [subset]);
  const widthOptions = useMemo(() => distinctSorted(subset.map((i) => i.width)), [subset]);
  const durometerOptions = useMemo(
    () => [...new Set(subset.map((i) => i.durometer).filter(Boolean))],
    [subset]
  );

  const filteredItems = useMemo(() => {
    const words = search.toUpperCase().split(/\s+/).filter(Boolean);
    return subset
      .filter(
        (i) =>
          (!thickness || i.thickness === thickness) &&
          (!width || i.width === width) &&
          (!durometer || i.durometer === durometer) &&
          words.every((w) =>
            `${i.description} ${i.skus.join(" ")} ${i.material}`.toUpperCase().includes(w)
          )
      )
      .sort(
        (a, b) =>
          Number(availability(b) > 0) - Number(availability(a) > 0) ||
          a.description.localeCompare(b.description)
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subset, search, thickness, width, durometer, location]);

  const asOfFormatted = new Date(`${SHOP.asOf}T12:00:00`).toLocaleDateString(undefined, {
    dateStyle: "medium",
  });

  const activeFilterCount =
    Number(location !== "") + Number(thickness !== "") + Number(width !== "") +
    Number(durometer !== "") + Number(inStockOnly);

  function clearFilters() {
    setLocation("");
    setThickness("");
    setWidth("");
    setDurometer("");
    setInStockOnly(true);
  }

  return (
    <div>
      <SiteHeader
        tagline={SHOP.tagline}
        adminEmail={adminEmail}
        unreadCount={unreadCount}
        notificationsHref="/admin?tab=notifications"
        onSignOut={signOut}
        switchPageHref={adminEmail ? "/admin" : undefined}
        switchPageLabel="Admin Dashboard"
      />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
        <div className="md:flex md:items-start md:gap-8">
          <FilterSidebar
            search={search}
            onSearchChange={setSearch}
            materials={materialsWithCounts}
            material={material}
            onMaterialChange={setMaterial}
            totalCount={pool.length}
            location={location}
            onLocationChange={setLocation}
            thickness={thickness}
            onThicknessChange={setThickness}
            thicknessOptions={thicknessOptions}
            width={width}
            onWidthChange={setWidth}
            widthOptions={widthOptions}
            durometer={durometer}
            onDurometerChange={setDurometer}
            durometerOptions={durometerOptions}
            inStockOnly={inStockOnly}
            onInStockOnlyChange={setInStockOnly}
            onClear={clearFilters}
          />

          <div className="min-w-0 md:flex-1">
            <div className="mb-4 flex gap-2.5 md:hidden">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search size, item…"
                aria-label="Search stock"
                className="min-h-11 flex-1 rounded-lg border border-line bg-background px-3 text-base text-foreground"
              />
              <button
                type="button"
                onClick={() => setFilterSheetOpen(true)}
                className="relative flex min-h-11 flex-none cursor-pointer items-center gap-1.5 rounded-lg bg-foreground px-3.5 text-sm font-medium text-background"
              >
                <FilterIcon className="h-4 w-4" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            <div className="mb-6 md:hidden">
              <MaterialChips
                materials={materialsWithCounts}
                active={material}
                onSelect={setMaterial}
                totalCount={pool.length}
              />
            </div>

            <div className="mb-1.5 flex items-center justify-between gap-3 text-sm text-muted">
              <p>
                {filteredItems.length.toLocaleString()} item{filteredItems.length === 1 ? "" : "s"}
              </p>
              <p>
                Stock as of <b className="text-foreground">{asOfFormatted}</b>
                {SHOP.phone && ` · ${SHOP.phone}`}
              </p>
            </div>
            <StockTable items={filteredItems} />
          </div>
        </div>
      </main>
      <StockFooter />

      <FilterSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        resultCount={filteredItems.length}
        location={location}
        onLocationChange={setLocation}
        thickness={thickness}
        onThicknessChange={setThickness}
        thicknessOptions={thicknessOptions}
        width={width}
        onWidthChange={setWidth}
        widthOptions={widthOptions}
        durometer={durometer}
        onDurometerChange={setDurometer}
        durometerOptions={durometerOptions}
        inStockOnly={inStockOnly}
        onInStockOnlyChange={setInStockOnly}
        onClear={clearFilters}
      />
    </div>
  );
}

function FilterIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className}>
      <path d="M4 5h16M7 12h10M10 19h4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
