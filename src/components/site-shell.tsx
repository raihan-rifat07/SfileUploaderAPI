"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Search, UploadCloud, BarChart3, BookOpen } from "lucide-react";
import { useState } from "react";

const links = [
  { href: "/latest", label: "Latest" },
  { href: "/trending", label: "Trending" },
  { href: "/docs", label: "API" },
  { href: "/dashboard", label: "Dashboard" }
];

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <div className="app-shell">
      <header className="nav-wrap">
        <div className="nav-glass">
          <Link href="/" className="brand" aria-label="SFileX home" onClick={() => setOpen(false)}>
            <img src="/logo-mark.svg" alt="" width="30" height="30" />
            <span>SFile<span className="brand-accent">X</span></span>
          </Link>

          <nav className="nav-links" aria-label="Primary navigation">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className={pathname === link.href || pathname.startsWith(`${link.href}/`) ? "nav-link active" : "nav-link"}>{link.label}</Link>
            ))}
          </nav>

          <div className="nav-actions">
            <Link className="icon-btn" href="/search" aria-label="Search"><Search size={16}/></Link>
            <Link className="upload-nav" href="/#upload"><UploadCloud size={16}/> Upload</Link>
            <Link className="signin-nav" href="/dashboard"><BarChart3 size={16}/> Creator</Link>
            <button className="mobile-toggle" onClick={() => setOpen((v) => !v)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>{open ? <X size={19}/> : <Menu size={19}/>}</button>
          </div>
        </div>
        {open && (
          <div className="mobile-menu">
            {links.map((link) => <Link key={link.href} href={link.href} onClick={() => setOpen(false)}>{link.label}</Link>)}
            <Link href="/docs" onClick={() => setOpen(false)}><BookOpen size={15}/> API Documentation</Link>
            <Link href="/#upload" onClick={() => setOpen(false)}><UploadCloud size={15}/> Start an upload</Link>
          </div>
        )}
      </header>

      <main>{children}</main>

      <footer className="footer container">
        <div className="footer-brand"><img src="/logo-mark.svg" alt="" width="24" height="24"/><span>SFileX</span></div>
        <div className="footer-copy">Independent TypeScript client · provider adapter · custom share URLs</div>
        <div className="footer-links"><Link href="/docs">API Docs</Link><a href="https://sfile.co/" target="_blank" rel="noreferrer">Sfile</a></div>
      </footer>
    </div>
  );
}
