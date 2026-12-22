"use client";

import { StockItem } from "../_lib/types";
import { formatQty, isLow, unitLabel } from "../_lib/format";

interface StockTableProps {
  items: StockItem[];
}

export function StockTable({ items }: StockTableProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-muted">
        Nothing matches. Try fewer words, another location, or untick &ldquo;Available now&rdquo; to
        see items on order.
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="border-b border-line px-2 py-2.5 text-left text-xs font-medium text-muted">
                Item
              </th>
              <th className="border-b border-line px-2 py-2.5 text-right text-xs font-medium text-muted">
                Texas
              </th>
              <th className="border-b border-line px-2 py-2.5 text-right text-xs font-medium text-muted">
                Ohio
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.sku}>
                <td className="border-b border-line px-2 py-2.5">
                  {item.description}
                  <br />
                  <span className="text-xs text-muted">{item.skus.join(" · ")}</span>
                </td>
                <AvailabilityCell qty={item.texas} onOrder={item.texasOnOrder} unit={item.unit} />
                <AvailabilityCell qty={item.ohio} onOrder={item.ohioOnOrder} unit={item.unit} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-line md:hidden">
        {items.map((item) => (
          <li key={item.sku} className="py-2.5">
            <div>
              {item.description}
              <br />
              <span className="text-xs text-muted">{item.skus.join(" · ")}</span>
            </div>
            <div className="mt-1 space-y-0.5 text-sm">
              <AvailabilityInline label="Texas" qty={item.texas} onOrder={item.texasOnOrder} unit={item.unit} />
              <AvailabilityInline label="Ohio" qty={item.ohio} onOrder={item.ohioOnOrder} unit={item.unit} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function AvailabilityCell({
  qty,
  onOrder,
  unit,
}: {
  qty: number;
  onOrder: number;
  unit: StockItem["unit"];
}) {
  const out = qty <= 0;
  const low = isLow(qty, unit);
  return (
    <td
      className={`tabular-nums whitespace-nowrap border-b border-line px-2 py-2.5 text-right ${
        out ? "text-danger" : low ? "text-warning" : ""
      }`}
    >
      <b className="font-semibold">{out ? "Out" : `${formatQty(qty)} ${unitLabel(qty, unit)}`}</b>
      {onOrder > 0 && (
        <span className="block text-xs text-primary">+{formatQty(onOrder)} on order</span>
      )}
    </td>
  );
}

function AvailabilityInline({
  label,
  qty,
  onOrder,
  unit,
}: {
  label: string;
  qty: number;
  onOrder: number;
  unit: StockItem["unit"];
}) {
  const out = qty <= 0;
  const low = isLow(qty, unit);
  return (
    <p className={out ? "text-danger" : low ? "text-warning" : ""}>
      <span className="text-muted">{label}: </span>
      <b className="font-semibold">{out ? "Out" : `${formatQty(qty)} ${unitLabel(qty, unit)}`}</b>
      {onOrder > 0 && (
        <span className="ml-1 text-xs text-primary">+{formatQty(onOrder)} on order</span>
      )}
    </p>
  );
}
