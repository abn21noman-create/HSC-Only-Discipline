import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HSC Discipline — Science Only (2028)",
  description:
    "Focused daily study discipline, exams, and realtime live exam rooms exclusively for HSC 2028 Science students.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1455e1",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="bn">
      <body className="min-h-screen bg-[#f4f7fb] text-ink-950 antialiased">
        {children}
      </body>
    </html>
  );
}
