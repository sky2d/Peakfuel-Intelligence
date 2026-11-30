import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Peakfuel Intelligence | Quick-Commerce Analytics",
  description: "Search visibility, stock availability, and competitive intelligence for Peakfuel.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
