"use client";

import { useMemo, useState } from "react";
import { AccessGate } from "./_components/access-gate";
import { MaterialChips } from "./_components/material-chips";
import { StockFilters } from "./_components/stock-filters";
import { StockFooter } from "./_components/stock-footer";
import { StockHeader } from "./_components/stock-header";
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
  const { adminEmail } = useAccessContext();
  const [search, setSearch] = useState("");
  const [material, setMaterial] = useState("");
  const [thickness, setThickness] = useState("");
  const [width, setWidth] = useState("");
  const [durometer, setDurometer] = useState("");
  const [location, setLocation] = useState<Location>("");
  const [inStockOnly, setInStockOnly] = useState(true);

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

  return (
    <div>
      <StockHeader
        name={SHOP.name}
        tagline={SHOP.tagline}
        asOf={SHOP.asOf}
        email={adminEmail ?? ""}
        phone={SHOP.phone}
      />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
        <MaterialChips
          materials={materialsWithCounts}
          active={material}
          onSelect={setMaterial}
          totalCount={pool.length}
        />
        <StockFilters
          search={search}
          onSearchChange={setSearch}
          thickness={thickness}
          onThicknessChange={setThickness}
          thicknessOptions={thicknessOptions}
          width={width}
          onWidthChange={setWidth}
          widthOptions={widthOptions}
          durometer={durometer}
          onDurometerChange={setDurometer}
          durometerOptions={durometerOptions}
          location={location}
          onLocationChange={setLocation}
          inStockOnly={inStockOnly}
          onInStockOnlyChange={setInStockOnly}
        />
        <p className="mb-1.5 text-sm text-muted">
          {filteredItems.length.toLocaleString()} item{filteredItems.length === 1 ? "" : "s"}
        </p>
        <StockTable items={filteredItems} />
      </main>
      <StockFooter />
    </div>
  );
}
