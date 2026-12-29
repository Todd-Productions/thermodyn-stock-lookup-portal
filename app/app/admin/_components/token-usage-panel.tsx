"use client";

import { useEffect, useState } from "react";
import { UsageMap } from "./usage-map";
import { getTokenUsage } from "../token-actions";
import { TokenUsageRow } from "../_lib/token-usage";

function formatTime(d: Date) {
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

// Validated categorical palette (see the dataviz skill's references/palette.md) — fixed order,
// cycled only in the unlikely case a token has more than eight distinct IPs on screen at once.
const IP_COLORS = [
  "#257de0", // blue
  "#f47230", // orange
  "#00b894", // aqua
  "#f2a600", // yellow
  "#ee7fac", // magenta
  "#008a17", // green
  "#6a4ce2", // violet
  "#ec4647", // red
];

export function TokenUsagePanel({ tokenId, highlightIp = null }: { tokenId: string; highlightIp?: string | null }) {
  const [usage, setUsage] = useState<TokenUsageRow[]>([]);
  const [usageHasMore, setUsageHasMore] = useState(false);
  const [usageLoading, setUsageLoading] = useState(true);
  const [expandedIps, setExpandedIps] = useState<Set<string>>(new Set());
  const [hoveredIp, setHoveredIp] = useState<string | null>(null);

  // Reset local state during render (not in an effect) whenever a different token's panel opens,
  // so stale usage rows from a previous token don't briefly flash before the fetch resolves.
  const [loadedForId, setLoadedForId] = useState<string | null>(null);
  if (tokenId !== loadedForId) {
    setLoadedForId(tokenId);
    setUsage([]);
    setUsageHasMore(false);
    setUsageLoading(true);
    setExpandedIps(new Set());
  }

  useEffect(() => {
    let ignore = false;
    getTokenUsage(tokenId, null).then(({ rows, hasMore }) => {
      if (ignore) return;
      setUsage(rows);
      setUsageHasMore(hasMore);
      setUsageLoading(false);
    });
    return () => {
      ignore = true;
    };
  }, [tokenId]);

  async function loadMoreUsage() {
    const last = usage[usage.length - 1];
    if (!last) return;
    setUsageLoading(true);
    try {
      const { rows, hasMore } = await getTokenUsage(tokenId, last.createdAt);
      setUsage((prev) => [...prev, ...rows]);
      setUsageHasMore(hasMore);
    } finally {
      setUsageLoading(false);
    }
  }

  function toggleExpanded(ip: string) {
    setExpandedIps((prev) => {
      const next = new Set(prev);
      if (next.has(ip)) next.delete(ip);
      else next.add(ip);
      return next;
    });
  }

  const ipGroups: { ip: string; count: number; latest: Date; earliest: Date; entries: TokenUsageRow[] }[] = [];
  const groupIndex = new Map<string, number>();
  for (const u of usage) {
    const key = u.ip ?? "—";
    const idx = groupIndex.get(key);
    if (idx === undefined) {
      groupIndex.set(key, ipGroups.length);
      ipGroups.push({ ip: key, count: 1, latest: u.createdAt, earliest: u.createdAt, entries: [u] });
    } else {
      const g = ipGroups[idx];
      g.count += 1;
      g.earliest = u.createdAt;
      g.entries.push(u);
    }
  }

  const ipColor = new Map(ipGroups.map((g, i) => [g.ip, IP_COLORS[i % IP_COLORS.length]]));

  const mapPoints = usage
    .filter((u): u is typeof u & { lat: number; lng: number } => u.lat != null && u.lng != null)
    .map((u) => ({
      id: u.id,
      lat: u.lat,
      lng: u.lng,
      label: `${u.createdAt.toLocaleString()} — ${[u.city, u.region, u.country].filter(Boolean).join(", ") || "Unknown location"}`,
      color: ipColor.get(u.ip ?? "—"),
      highlighted: highlightIp != null && u.ip === highlightIp,
      ip: u.ip ?? "—",
    }));

  const allSuccess = usage.every((u) => u.success);
  const blockedCount = usage.filter((u) => !u.success).length;

  return (
    <div>
      {mapPoints.length > 0 && (
        <div className="mb-4">
          <UsageMap points={mapPoints} hoveredIp={hoveredIp} />
        </div>
      )}

      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-semibold text-foreground">Usage by IP address</h3>
        {usage.length > 0 && (
          <p className="text-xs text-muted">
            Last {usage.length} {usage.length === 1 ? "use" : "uses"}
            {" · "}
            {allSuccess ? "all successful" : `${blockedCount} blocked`}
          </p>
        )}
      </div>

      {usageLoading && usage.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Loading…</p>
      ) : usage.length === 0 ? (
        <p className="mt-2 text-sm text-muted">No recorded usage yet.</p>
      ) : (
        <div className="mt-2 divide-y divide-line rounded-lg border border-line">
          {ipGroups.map((g) => {
            const isNew = highlightIp != null && g.ip === highlightIp;

            if (g.count === 1) {
              const e = g.entries[0];
              return (
                <div
                  key={g.ip}
                  onMouseEnter={() => setHoveredIp(g.ip)}
                  onMouseLeave={() => setHoveredIp(null)}
                  className={`flex items-center justify-between gap-3 px-4 py-3 ${isNew ? "bg-primary/10" : ""}`}
                >
                  <div>
                    <p className="flex items-center gap-2">
                      <span
                        aria-hidden
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: ipColor.get(g.ip) }}
                      />
                      <span className="font-mono text-sm text-foreground">{g.ip}</span>
                    </p>
                    <p className="text-xs text-muted">{formatTime(g.latest)}</p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      e.success ? "bg-success/15 text-success" : "bg-danger/15 text-danger"
                    }`}
                  >
                    {e.success ? "Success" : "Blocked"}
                  </span>
                </div>
              );
            }

            const expanded = expandedIps.has(g.ip);
            return (
              <div key={g.ip}>
                <button
                  type="button"
                  onClick={() => toggleExpanded(g.ip)}
                  onMouseEnter={() => setHoveredIp(g.ip)}
                  onMouseLeave={() => setHoveredIp(null)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left hover:bg-soft ${
                    isNew ? "bg-primary/10" : ""
                  }`}
                >
                  <div>
                    <p className="flex items-center gap-2">
                      <span
                        aria-hidden
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: ipColor.get(g.ip) }}
                      />
                      <span className="font-mono text-sm text-foreground">{g.ip}</span>
                    </p>
                    <p className="text-xs text-muted">{`${formatTime(g.earliest)} – ${formatTime(g.latest)}`}</p>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-foreground">
                    <span>{g.count} uses</span>
                    <span className="text-muted">{expanded ? "−" : "+"}</span>
                  </div>
                </button>
                <div
                  className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                    expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="space-y-1.5 bg-soft px-4 py-3 text-xs">
                      {g.entries.map((e) => (
                        <div key={e.id} className="flex items-center justify-between gap-3">
                          <span className="text-muted">{e.createdAt.toLocaleString()}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 font-medium ${
                              e.success ? "bg-success/15 text-success" : "bg-danger/15 text-danger"
                            }`}
                          >
                            {e.success ? "Success" : "Blocked"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {usageHasMore && (
        <div className="mt-3 text-center">
          <button
            type="button"
            onClick={loadMoreUsage}
            disabled={usageLoading}
            className="cursor-pointer text-sm font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-60"
          >
            {usageLoading ? "Loading…" : "Load older activity"}
          </button>
        </div>
      )}
    </div>
  );
}
