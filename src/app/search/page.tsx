"use client";
import { SiteShell } from "@/src/components/site-shell";
import { FileList } from "@/src/components/file-list";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
function Inner(){const params=useSearchParams();const q=params.get("q")||"";return q?<FileList endpoint={`/api/search?q=${encodeURIComponent(q)}`} title={`Results for “${q}”`} eyebrow="Search" query={q} activeTab="search"/>:<section className="section page-section"><div className="container"><div className="section-head"><div><div className="eyebrow">Search</div><h1>Search files</h1><p>Use the homepage search box or add <code>?q=keyword</code> to the URL.</p></div></div></div></section>}
export default function SearchPage(){return <SiteShell><Suspense fallback={<section className="section page-section"><div className="container">Loading search…</div></section>}><Inner/></Suspense></SiteShell>}
