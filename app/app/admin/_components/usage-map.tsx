"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MapLibreMap, Marker, Popup } from "maplibre-gl";
import { useEffect, useRef } from "react";

export interface MapPoint {
  id: string;
  lat: number;
  lng: number;
  label: string;
  color?: string;
  highlighted?: boolean;
  ip?: string;
}

// The flagged "new location" pin gets a permanent amber glow (on top of its own IP color)
// so it's still easy to spot; hovering a marker always wins visually over that glow.
function applyMarkerEmphasis(marker: Marker, { hovered, highlighted }: { hovered: boolean; highlighted: boolean }) {
  const svg = marker.getElement().querySelector("svg");
  if (!svg) return;
  svg.style.transition = "transform 120ms ease-out, filter 120ms ease-out";
  svg.style.transformOrigin = "bottom center";
  if (hovered) {
    svg.style.transform = "scale(1.25)";
    svg.style.filter = "drop-shadow(0 3px 6px rgba(0,0,0,0.5))";
  } else if (highlighted) {
    svg.style.transform = "scale(1.1)";
    svg.style.filter = "drop-shadow(0 0 5px rgba(217,119,6,0.9))";
  } else {
    svg.style.transform = "";
    svg.style.filter = "";
  }
}

// Free, no-API-key vector tiles — see https://openfreemap.org
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

// MapLibre 6 ships ESM-only, and its worker bootstrapping builds a URL from `import.meta.url` at
// runtime — a pattern Turbopack cannot statically resolve, which fails the production build
// outright if the library is imported as a local module. Loading it from a CDN through a genuine
// runtime dynamic import (a full URL, not a local specifier) keeps it entirely out of Turbopack's
// bundle graph, so that import.meta.url resolves against the CDN and "just works" as the library
// intends. Only types are imported locally below; nothing from the real package ships in our bundle.
const MAPLIBRE_CDN_URL = "https://cdn.jsdelivr.net/npm/maplibre-gl@6.23.1/dist/maplibre-gl.mjs";

type MapLibreModule = typeof import("maplibre-gl");

export function UsageMap({ points, hoveredIp = null }: { points: MapPoint[]; hoveredIp?: string | null }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<{ map: MapLibreMap; gl: MapLibreModule } | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const popupsRef = useRef<Popup[]>([]);
  const pointsRef = useRef<MapPoint[]>([]);
  const readyRef = useRef<Promise<void> | null>(null);
  const hoveredIpRef = useRef<string | null>(hoveredIp);

  // Load the library + create the map once.
  useEffect(() => {
    if (!containerRef.current) return;
    let cancelled = false;

    readyRef.current = import(/* webpackIgnore: true */ MAPLIBRE_CDN_URL).then((gl: MapLibreModule) => {
      if (cancelled || !containerRef.current) return;
      const map = new gl.Map({
        container: containerRef.current,
        style: STYLE_URL,
        center: [0, 20],
        zoom: 1,
      });
      map.addControl(new gl.NavigationControl(), "top-right");
      stateRef.current = { map, gl };
      return new Promise<void>((resolve) => {
        if (map.isStyleLoaded()) resolve();
        else map.once("load", () => resolve());
      });
    });

    return () => {
      cancelled = true;
      stateRef.current?.map.remove();
      stateRef.current = null;
    };
  }, []);

  // Place markers / fit the viewport whenever `points` changes, waiting for the map to be
  // ready first (it may still be loading the library/style on the very first render).
  useEffect(() => {
    let cancelled = false;
    readyRef.current?.then(() => {
      if (cancelled || !stateRef.current) return;
      const { map, gl } = stateRef.current;

      markersRef.current.forEach((marker) => marker.remove());
      popupsRef.current.forEach((popup) => popup.remove());

      const newMarkers: Marker[] = [];
      const newPopups: Popup[] = [];
      points.forEach((p) => {
        const popup = new gl.Popup({ offset: 16, closeButton: false, closeOnClick: false }).setText(p.label);
        const marker = new gl.Marker({ color: p.color ?? "#0f4c8c" }).setLngLat([p.lng, p.lat]).addTo(map);
        const el = marker.getElement();
        el.addEventListener("mouseenter", () => popup.setLngLat([p.lng, p.lat]).addTo(map));
        el.addEventListener("mouseleave", () => popup.remove());
        applyMarkerEmphasis(marker, { hovered: p.ip != null && p.ip === hoveredIpRef.current, highlighted: !!p.highlighted });
        newMarkers.push(marker);
        newPopups.push(popup);
      });
      markersRef.current = newMarkers;
      popupsRef.current = newPopups;
      pointsRef.current = points;

      if (points.length > 1) {
        const bounds = new gl.LngLatBounds();
        points.forEach((p) => bounds.extend([p.lng, p.lat]));
        map.fitBounds(bounds, { padding: 48, maxZoom: 13, duration: 0 });
      } else if (points.length === 1) {
        map.jumpTo({ center: [points[0].lng, points[0].lat], zoom: 8 });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [points]);

  // Highlight whichever marker(s) match the IP currently hovered in the usage list, without
  // rebuilding the markers themselves.
  useEffect(() => {
    hoveredIpRef.current = hoveredIp;
    markersRef.current.forEach((marker, i) => {
      const point = pointsRef.current[i];
      applyMarkerEmphasis(marker, { hovered: hoveredIp != null && point?.ip === hoveredIp, highlighted: !!point?.highlighted });
    });
  }, [hoveredIp]);

  return <div ref={containerRef} className="h-64 w-full overflow-hidden rounded-lg" />;
}
