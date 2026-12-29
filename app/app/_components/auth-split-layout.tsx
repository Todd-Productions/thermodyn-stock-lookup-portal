import Image from "next/image";
import { ReactNode } from "react";

export function AuthSplitLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen content-start md:content-stretch md:grid-cols-2">
      <div className="relative flex h-40 flex-col overflow-hidden bg-primary p-6 sm:h-48 md:h-auto md:p-10 lg:p-14">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- plain <img> for the local SVG; no next/image optimization needed for a vector asset, and its CSS keyframes need to keep running */}
          <img src="/wave-map.svg" alt="" className="h-full w-full object-cover object-left" />
        </div>

        <Image
          src="/Thermodyn_logo_White_main.png"
          alt="Thermodyn Corporation"
          width={269}
          height={68}
          className="relative h-auto w-36 [filter:drop-shadow(0_1px_2px_rgba(0,0,0,0.9))_drop-shadow(0_3px_10px_rgba(0,0,0,0.75))] md:w-64"
        />
      </div>

      <div className="flex items-center justify-center px-4 py-8 md:py-12">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
