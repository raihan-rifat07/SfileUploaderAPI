"use client";

import Link from "next/link";
import { ArrowRight, BarChart3, CheckCircle2, FileArchive, FileImage, FileSearch, FileText, Package, Search, ShieldCheck, UploadCloud, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { SiteShell } from "@/src/components/site-shell";
import { UploadPanel } from "@/src/components/upload-panel";
import { FileCard } from "@/src/components/file-card";
import type { ApiEnvelope, FileItem } from "@/src/types";

const features = [
  { icon: <Zap size={18}/>, title: "Resumable uploads", text: "Files are sent as 1 MB chunks so the provider adapter can retry or resume individual pieces." },
  { icon: <ShieldCheck size={18}/>, title: "Provider-safe proxy", text: "Browser requests stay behind your Next.js API routes, keeping provider headers and transport details off the client." },
  { icon: <Search size={18}/>, title: "Search + discovery", text: "Surface public search, latest uploads, trending downloads and category pages in one consistent UI." },
  { icon: <BarChart3 size={18}/>, title: "Creator dashboard", text: "A focused analytics shell for uploader workflows, links, activity and deployment health." },
  { icon: <Package size={18}/>, title: "File-first metadata", text: "Dedicated file pages show type, size, uploader, date, downloads and direct provider links." },
];

const cats = [
  ["apk", "APK", <Package size={16}/>], ["config", "Config", <FileArchive size={16}/>], ["document", "Document", <FileText size={16}/>], ["image", "Image", <FileImage size={16}/>], ["other", "Other", <FileSearch size={16}/>]
];

export default function Home() {
  const [latest, setLatest] = useState<FileItem[]>([]);
  const [trending, setTrending] = useState<FileItem[]>([]);
  const [query, setQuery] = useState("");
  useEffect(() => {
    void Promise.all([
      fetch("/api/latest", { cache: "no-store" }).then(r => r.json() as Promise<ApiEnvelope<FileItem[]>>),
      fetch("/api/trending", { cache: "no-store" }).then(r => r.json() as Promise<ApiEnvelope<FileItem[]>>)
    ]).then(([a,b]) => { setLatest(a.data || []); setTrending(b.data || []); }).catch(() => {});
  }, []);

  return <SiteShell>
    <section className="hero">
      <div className="container hero-grid">
        <div>
          <div className="eyebrow">SFileX / TypeScript suite</div>
          <h1>Share files with a <em>cleaner</em> interface.</h1>
          <p className="hero-copy">A professional front end and API wrapper inspired by the interaction density of modern temp-mail tools, adapted for Sfile-style uploads, discovery, public file pages and creator workflows.</p>
          <div className="hero-badges"><span className="mini-badge"><span className="mini-dot"/> Provider connected</span><span className="mini-badge">1 MB chunking</span><span className="mini-badge">Custom share URLs</span></div>
        </div>
        <div className="hero-orbit" aria-hidden="true">
          <div className="glow" />
          <div className="device">
            <div className="device-screen">
              <div className="device-bar"><div className="device-dots"><span/><span/><span/></div><span>SFileX / dashboard</span><span>•••</span></div>
              <div className="device-search">Search files, archives, apps…</div>
              <div className="device-card"><strong>Trending today</strong><small>Popular downloads · last 24h</small>
                {trending.slice(0,3).map((f) => <div className="device-row" key={f.short}><div className="device-file"><i>FX</i><div><b>{f.name}</b><span>{f.size}</span></div></div><span className="device-pill">{typeof f.downloads === "number" ? `${f.downloads} downloads` : f.date}</span></div>)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section className="section" id="upload">
      <div className="container"><div className="section-head"><div><div className="eyebrow">Start here</div><h2>Upload once. Share everywhere.</h2><p>The uploader mirrors the resumable flow in your supplied Sfile uploader, but exposes it through a polished web experience.</p></div></div><UploadPanel/></div>
    </section>

    <section className="section alt">
      <div className="container"><div className="section-head"><div><div className="eyebrow">Discover</div><h2>Everything around the file.</h2><p>Search and discovery are first-class pages, not buried API calls.</p></div></div>
        <div className="categories">{cats.map(([slug,label,icon]) => <Link key={String(slug)} href={`/category/${slug}`} className="category-card"><span>{icon}</span><div><strong>{String(label)}</strong><small>Browse {String(label).toLowerCase()}</small></div></Link>)}</div>
        <div className="home-lists" style={{marginTop:14}}>
          <div className="list-card"><div className="list-card-head"><h3>Latest uploads</h3><Link href="/latest">View all <ArrowRight size={12}/></Link></div><div className="mini-list">{latest.slice(0,5).map(f=><FileCard key={f.short} file={f} compact/>)}</div></div>
          <div className="list-card"><div className="list-card-head"><h3>Trending today</h3><Link href="/trending">View all <ArrowRight size={12}/></Link></div><div className="mini-list">{trending.slice(0,5).map(f=><FileCard key={f.short} file={f} compact/>)}</div></div>
        </div>
      </div>
    </section>

    <section className="section">
      <div className="container"><div className="section-head center"><div className="eyebrow">Built for shipping</div><h2>Small surface. Serious functionality.</h2><p>Each feature is separated into components and provider adapters, so the UI can evolve without rewriting upload transport.</p></div>
        <div className="feature-grid">{features.map(f=><article className="feature-card" key={f.title}><div className="feature-icon">{f.icon}</div><h3>{f.title}</h3><p>{f.text}</p></article>)}</div>
      </div>
    </section>

    <section className="section alt">
      <div className="container">
        <div className="section-head split"><div><div className="eyebrow">Quick search</div><h2>Find a file fast.</h2><p>Type a filename, archive name or app name and jump into the public discovery flow.</p></div><Link href="/docs" className="button ghost">Read API docs <ArrowRight size={15}/></Link></div>
        <form className="upload-fields" onSubmit={(e) => { e.preventDefault(); if (query.trim()) window.location.href = `/search?q=${encodeURIComponent(query.trim())}`; }}><label><span>Search query</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="e.g. android, config, backup.zip"/></label><button className="button primary"><Search size={16}/> Search Sfile</button></form>
      </div>
    </section>
  </SiteShell>;
}
