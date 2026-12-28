import Image from "next/image";
import { ReactNode } from "react";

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
      </div>

      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
