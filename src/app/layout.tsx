import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Growth Ops Dashboard",
  description: "Sales, leads, and conversion analytics for the agency and its clients.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
