import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Thermodyn Corporation — Stock Check",
  description: "Search current rubber sheet, roll and gasket stock.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
