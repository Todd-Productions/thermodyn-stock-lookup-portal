import Image from "next/image";
import { ReactNode } from "react";

const MATERIAL_BADGES = ["Neoprene", "Buna / Nitrile", "EPDM", "Viton / FKM", "Silicone", "Gasket sheet"];

export function AuthSplitLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-primary md:flex md:flex-col md:p-10 lg:p-14">
        <div
          aria-hidden
          className="bg-zoom-layer pointer-events-none absolute inset-0 bg-cover bg-left [animation:bg-zoom_8s_ease-in-out_infinite_alternate]"
          style={{ backgroundImage: "url(/rightblue-map.jpg)" }}
        />

        <Image
          src="/Thermodyn_logo_White_main.png"
          alt="Thermodyn Corporation"
          width={269}
          height={68}
          className="relative h-auto w-64"
        />

        <div className="relative flex flex-1 items-center">
          <div className="rounded-xl bg-black/45 p-6 backdrop-blur-sm">
            <h2 className="font-serif text-3xl font-semibold leading-tight text-primary-foreground">
              Rubber sheet, roll &amp; gasket stock — on demand.
            </h2>
            <p className="mt-3 max-w-sm text-sm text-primary-foreground/80">
              Real-time availability across our Texas and Ohio warehouses, for the materials your
              shop runs on.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {MATERIAL_BADGES.map((m) => (
                <span
                  key={m}
                  className="rounded-full border border-primary-foreground/25 bg-primary-foreground/10 px-3 py-1 text-xs font-medium text-primary-foreground/90"
                >
                  {m}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
