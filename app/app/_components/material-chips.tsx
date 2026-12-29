"use client";

interface MaterialChipsProps {
  materials: { name: string; count: number }[];
  active: string;
  onSelect: (material: string) => void;
  totalCount: number;
}

export function MaterialChips({ materials, active, onSelect, totalCount }: MaterialChipsProps) {
  return (
    <div role="group" aria-label="Material" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6">
      <button
        type="button"
        aria-pressed={active === ""}
        onClick={() => onSelect("")}
        className={chipClass(active === "")}
      >
        All <small className="ml-1 opacity-70">{totalCount}</small>
      </button>
      {materials.map((m) => (
        <button
          key={m.name}
          type="button"
          aria-pressed={active === m.name}
          onClick={() => onSelect(m.name)}
          className={chipClass(active === m.name)}
        >
          {m.name} <small className="ml-1 opacity-70">{m.count}</small>
        </button>
      ))}
    </div>
  );
}

function chipClass(pressed: boolean) {
  return [
    "min-h-9 flex-none rounded-full border px-3.5 text-sm font-medium transition-colors",
    pressed
      ? "border-foreground bg-foreground text-background"
      : "border-line bg-background text-foreground hover:border-foreground/40",
  ].join(" ");
}
