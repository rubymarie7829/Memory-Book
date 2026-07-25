import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MemoryBook — a living family history",
  description:
    "Preserve the stories, photos, and voice of someone you love. A collaborative biography for your family, kept for generations.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
