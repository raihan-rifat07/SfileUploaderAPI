import type { Metadata } from "next";
import "./globals.css";
import "sileo/styles.css";
import { Toaster } from "sileo";

export const metadata: Metadata = {
  title: "SFileX — Share, discover and manage files",
  description: "A polished TypeScript Sfile.co client with resumable guest uploads, search, latest, trending, categories, file pages, creator dashboard and custom share URLs.",
  keywords: ["file sharing", "SFileX", "Sfile client", "file uploader"],
  icons: { icon: "/favicon.svg", apple: "/icon.svg" },
  openGraph: { title: "SFileX — File sharing, rebuilt", description: "Upload, discover and share files through a clean TypeScript interface.", type: "website", images: [{ url: "/preview.png", width: 1600, height: 1000, alt: "SFileX preview" }] }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<Toaster position="top-right" theme="system" /></body></html>;
}
