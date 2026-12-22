"use client";

import { Location } from "../_lib/types";

interface StockFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  thickness: string;
  onThicknessChange: (value: string) => void;
  thicknessOptions: string[];
  width: string;
  onWidthChange: (value: string) => void;
  widthOptions: string[];
  durometer: string;
  onDurometerChange: (value: string) => void;
  durometerOptions: string[];
  location: Location;
  onLocationChange: (value: Location) => void;
  inStockOnly: boolean;
  onInStockOnlyChange: (value: boolean) => void;
}

const inputClass = "min-h-11 rounded-lg border border-line bg-background px-3 text-base text-foreground";
const selectClass = `${inputClass} w-auto flex-none`;

export function StockFilters({
  search,
  onSearchChange,
  thickness,
  onThicknessChange,
  thicknessOptions,
  width,
  onWidthChange,
  widthOptions,
  durometer,
  onDurometerChange,
  durometerOptions,
  location,
  onLocationChange,
  inStockOnly,
  onInStockOnlyChange,
}: StockFiltersProps) {
  return (
    <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
      <input
        type="search"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Search item, size, durometer… e.g. neop 1/8 48"
        aria-label="Search stock"
        className={`${inputClass} min-w-[220px] flex-1`}
      />
      <select
        value={thickness}
        onChange={(e) => onThicknessChange(e.target.value)}
        aria-label="Thickness"
        className={selectClass}
      >
        <option value="">Any thickness</option>
        {thicknessOptions.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <select
        value={width}
        onChange={(e) => onWidthChange(e.target.value)}
        aria-label="Width"
        className={selectClass}
      >
        <option value="">Any width</option>
        {widthOptions.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <select
        value={durometer}
        onChange={(e) => onDurometerChange(e.target.value)}
        aria-label="Durometer"
        className={selectClass}
      >
        <option value="">Any durometer</option>
        {durometerOptions.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <select
        value={location}
        onChange={(e) => onLocationChange(e.target.value as Location)}
        aria-label="Location"
        className={selectClass}
      >
        <option value="">Texas or Ohio</option>
        <option value="tx">Texas</option>
        <option value="oh">Ohio</option>
      </select>
      <label className="flex min-h-11 items-center gap-2 text-sm text-foreground">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => onInStockOnlyChange(e.target.checked)}
          className="h-5 w-5"
        />
        Available now
      </label>
    </div>
  );
}
