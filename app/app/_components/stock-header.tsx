import Image from "next/image";

interface StockHeaderProps {
  name: string;
  tagline: string;
  asOf: string;
  email: string;
  phone: string;
}

export function StockHeader({ name, tagline, asOf, email, phone }: StockHeaderProps) {
  const formatted = new Date(`${asOf}T12:00:00`).toLocaleDateString(undefined, {
    dateStyle: "medium",
  });
  const contact = [phone, email].filter(Boolean).join(" · ");

  return (
    <header className="border-b border-line bg-primary">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div>
            <Image
              src="/Thermodyn_logo_White_main.png"
              alt={name}
              width={269}
              height={68}
              className="h-auto max-h-[68px] w-auto"
              priority
            />
            <p className="mt-2.5 text-sm text-primary-foreground/90">{tagline}</p>
          </div>
          <div className="text-sm text-primary-foreground/80">
            <p className="whitespace-nowrap">
              Stock as of <b className="text-primary-foreground">{formatted}</b>
            </p>
            {contact && <p className="mt-1.5">{contact}</p>}
          </div>
        </div>
      </div>
    </header>
  );
}
