import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FreshPol Laundry",
  description: "Kasir dan pembukuan FreshPol Laundry",
  icons: { apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "FreshPol", statusBarStyle: "default" },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#0384b4",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body className="antialiased text-slate-900">{children}</body>
    </html>
  );
}
