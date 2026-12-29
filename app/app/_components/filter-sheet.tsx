"use client";

import { useEffect } from "react";
import { Location } from "../_lib/types";

interface FilterSheetProps {
  open: boolean;
  onClose: () => void;
  resultCount: number;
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

export function FilterSheet({
  open,
  onClose,
  resultCount,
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
}: FilterSheetProps) {
  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Filters"
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40"
      onClick={onClose}
    >
      <div
        className="sheet-in flex max-h-[85vh] w-full flex-col overflow-y-auto rounded-t-2xl bg-background p-5 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-foreground">Filters</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-soft hover:text-foreground"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4">
          <p className={labelClass}>Warehouse</p>
          <div role="group" aria-label="Warehouse" className="flex rounded-lg border border-line p-1">
            {(
              [
                { value: "", label: "Either" },
                { value: "tx", label: "Texas" },
                { value: "oh", label: "Ohio" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.label}
                type="button"
                aria-pressed={location === opt.value}
                onClick={() => onLocationChange(opt.value)}
                className={`min-h-9 flex-1 cursor-pointer rounded-md text-sm font-medium transition-colors ${
                  location === opt.value ? "bg-foreground text-background" : "text-foreground hover:bg-soft"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-4">
          <div>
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
          <div>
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
        </div>

        <div className="mb-4">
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

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClear}
            className="min-h-11 flex-none cursor-pointer rounded-lg border border-line bg-background px-5 text-sm font-medium text-foreground hover:bg-soft"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 flex-1 cursor-pointer rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            Show {resultCount.toLocaleString()} item{resultCount === 1 ? "" : "s"}
          </button>
        </div>
      </div>
    </div>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className}>
      <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
