import Image from "next/image";
import { ReactNode } from "react";

// [left%, top%] within the map image's own box, sampled directly from the actual dot
// centers in /public/rightblue-map.jpg (746x513) so every marker sits on a real dot
// instead of open ocean. Durations/delays below are derived from the index so each
// marker cycles on and off independently rather than all pulsing in sync.
const HIGHLIGHT_DOT_POSITIONS: [number, number][] = [
  [4.3, 3.9], [14.1, 3.9], [22.5, 7.2], [32, 5.7], [36.9, 2.3], [52.1, 3.7], [95.3, 7.6],
  [72.1, 7.6], [85.4, 9.2], [74.4, 7.8], [4.2, 17.3], [22.8, 16.8], [14.5, 16.4], [31.5, 16.6],
  [66.9, 17.3], [85.4, 17.3], [94.2, 16.6], [52.1, 19.7], [59.8, 17.3], [77.9, 16.4],
  [13.5, 28.5], [23.9, 24.8], [50, 26.9], [59.4, 26.9], [68.1, 27.9], [77.2, 26.9],
  [86.6, 30], [95.3, 27.3], [4.2, 27.9], [44.9, 28.5], [50, 37.4], [5.2, 39], [13, 39],
  [20.1, 35.1], [59.1, 39], [68, 37.2], [77.9, 39], [85.5, 39], [95.3, 39], [42.9, 41.5],
  [6.8, 49.5], [59.1, 51.1], [68, 50.9], [76.8, 49.5], [85.5, 50.9], [95.3, 49.5],
  [40.8, 50.9], [51.1, 49.5], [9.9, 54.8], [40.8, 59.8], [51.1, 59.8], [59.4, 61.4],
  [68.1, 63], [79.4, 57.7], [84.5, 57.5], [12.5, 65.1], [95.3, 61.4], [5.4, 61.4],
  [13, 71.9], [22.7, 73.5], [51.1, 71.9], [59.4, 71.9], [65.8, 70.2], [94.1, 73.5],
  [90.8, 68.2], [30, 75.6], [15.1, 82.3], [22.8, 84.4], [28.4, 83], [53.6, 84], [59.1, 82.5],
  [68.8, 84.6], [97.9, 88.3], [13.5, 92.8], [21.7, 94.5], [53.8, 91.2], [58.7, 92.8], [97.9, 89.1],
];

const DOT_DURATIONS = [6, 7, 8, 9, 10, 11, 12];
const DOT_DELAYS = [0, 1.3, 2.6, 3.9, 5.2, 6.5, 7.8, 9.1, 10.4, 11.7];

export function AuthSplitLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen content-start md:content-stretch md:grid-cols-2">
      <div className="relative flex h-40 flex-col overflow-hidden bg-primary p-6 sm:h-48 md:h-auto md:p-10 lg:p-14">
        {/*
          This box always keeps the same 746:513 aspect ratio as the map image, so its edge-to-edge
          content never changes regardless of the panel's own shape: a short, wide mobile banner
          fills it by width, a tall, narrow desktop panel fills it by height. Because the highlight
          dots below are positioned as percentages *of this box* (not of the outer panel), they stay
          correctly aligned with the real dots in the image either way, instead of only matching one
          specific aspect ratio.
        */}
        <div
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 h-auto w-full md:h-full md:w-auto"
          style={{ aspectRatio: "746 / 513" }}
        >
          <Image src="/rightblue-map.jpg" alt="" fill preload className="object-cover object-left" />

          {HIGHLIGHT_DOT_POSITIONS.map(([left, top], i) => {
            const duration = `${DOT_DURATIONS[i % DOT_DURATIONS.length]}s`;
            const delay = `${DOT_DELAYS[i % DOT_DELAYS.length]}s`;
            return (
              <span
                key={i}
                className="dot-cycle absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-foreground/90"
                style={{ left: `${left}%`, top: `${top}%`, animationDuration: duration, animationDelay: delay }}
              >
                <span className="map-ping absolute inset-0 rounded-full bg-primary-foreground" style={{ animationDelay: delay }} />
              </span>
            );
          })}
        </div>

        <Image
          src="/Thermodyn_logo_White_main.png"
          alt="Thermodyn Corporation"
          width={269}
          height={68}
          className="relative h-auto w-36 md:w-64"
        />
      </div>

      <div className="flex items-center justify-center px-4 py-8 md:py-12">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
