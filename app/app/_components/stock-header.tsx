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
    <header className="border-b border-line">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <h1 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl">
              {name}
            </h1>
            <p className="mt-1.5 text-muted">{tagline}</p>
          </div>
          <div className="text-sm text-muted">
            <p className="whitespace-nowrap">
              Stock as of <b className="text-foreground">{formatted}</b>
            </p>
            {contact && <p className="mt-1.5">{contact}</p>}
          </div>
        </div>
      </div>
    </header>
  );
}
