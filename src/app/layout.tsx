import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fashion Asia Limited — Digital Fabric Library | Northern Tosrifa Group",
  description:
    "B2B Digital Fabric Catalog & Swatch Specification Platform for Northern Tosrifa Group & Fashion Asia Limited.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F4F5F7] font-sans text-[#343A40] antialiased">
        {children}
      </body>
    </html>
  );
}
