"use client";

import { Location } from "../_lib/types";

interface FilterSidebarProps {
  search: string;
  onSearchChange: (value: string) => void;
  materials: { name: string; count: number }[];
  material: string;
  onMaterialChange: (value: string) => void;
  totalCount: number;
  location: Location;
  onLocationChange: (value: Location) => void;
  thickness: string;
  onThicknessChange: (value: string) => void;
  thicknessOptions: string[];
  width: string;
  onWidthChange: (value: string) => void;
  widthOptions: string[];
  durometer: string;
  onDurometerChange: (value: string) => void;
  durometerOptions: string[];
  inStockOnly: boolean;
  onInStockOnlyChange: (value: boolean) => void;
  onClear: () => void;
}

const inputClass = "min-h-11 w-full rounded-lg border border-line bg-background px-3 text-base text-foreground";
const labelClass = "mb-2 text-xs font-semibold uppercase tracking-wide text-muted";

export function FilterSidebar({
  search,
  onSearchChange,
  materials,
  material,
  onMaterialChange,
  totalCount,
  location,
  onLocationChange,
  thickness,
  onThicknessChange,
  thicknessOptions,
  width,
  onWidthChange,
  widthOptions,
  durometer,
  onDurometerChange,
  durometerOptions,
  inStockOnly,
  onInStockOnlyChange,
  onClear,
}: FilterSidebarProps) {
  return (
    <aside className="hidden md:block md:w-60 md:flex-none">
      <input
        type="search"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Search item, size, durometer…"
        aria-label="Search stock"
        className={`${inputClass} mb-5`}
      />

      <div className="mb-5">
        <p className={labelClass}>Material</p>
        <div role="group" aria-label="Material" className="flex flex-col gap-0.5">
          <button
            type="button"
            aria-pressed={material === ""}
            onClick={() => onMaterialChange("")}
            className={rowClass(material === "")}
          >
            <span>All</span>
            <span className={countClass(material === "")}>{totalCount}</span>
          </button>
          {materials.map((m) => (
            <button
              key={m.name}
              type="button"
              aria-pressed={material === m.name}
              onClick={() => onMaterialChange(m.name)}
              className={rowClass(material === m.name)}
            >
              <span>{m.name}</span>
              <span className={countClass(material === m.name)}>{m.count}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mb-5">
        <p className={labelClass}>Warehouse</p>
        <select
          value={location}
          onChange={(e) => onLocationChange(e.target.value as Location)}
          aria-label="Warehouse"
          className={inputClass}
        >
          <option value="">Texas or Ohio</option>
          <option value="tx">Texas</option>
          <option value="oh">Ohio</option>
        </select>
      </div>

      <div className="mb-5">
        <p className={labelClass}>Thickness</p>
        <select
          value={thickness}
          onChange={(e) => onThicknessChange(e.target.value)}
          aria-label="Thickness"
          className={inputClass}
        >
          <option value="">Any</option>
          {thicknessOptions.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </div>

      <div className="mb-5">
        <p className={labelClass}>Width</p>
        <select
          value={width}
          onChange={(e) => onWidthChange(e.target.value)}
          aria-label="Width"
          className={inputClass}
        >
          <option value="">Any</option>
          {widthOptions.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </div>

      <div className="mb-5">
        <p className={labelClass}>Durometer</p>
        <select
          value={durometer}
          onChange={(e) => onDurometerChange(e.target.value)}
          aria-label="Durometer"
          className={inputClass}
        >
          <option value="">Any</option>
          {durometerOptions.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </div>

      <label className="mb-5 flex min-h-11 items-center gap-2 text-sm text-foreground">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => onInStockOnlyChange(e.target.checked)}
          className="h-5 w-5"
        />
        Available now
      </label>

      <button
        type="button"
        onClick={onClear}
        className="min-h-11 w-full cursor-pointer rounded-lg border border-line bg-background text-sm font-medium text-foreground hover:bg-soft"
      >
        Clear filters
      </button>
    </aside>
  );
}

function rowClass(active: boolean) {
  return [
    "flex min-h-9 cursor-pointer items-center justify-between rounded-lg px-3 text-left text-sm font-medium transition-colors",
    active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-soft",
  ].join(" ");
}

function countClass(active: boolean) {
  return active ? "text-primary-foreground/80" : "text-muted";
}
