"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, Search } from "lucide-react";
import { sileo } from "sileo";
import type { ApiEnvelope, FileItem } from "@/src/types";
import { FileCard } from "@/src/components/file-card";
import { DiscoveryTabs } from "@/src/components/discovery-tabs";

export function FileList({ endpoint, title, eyebrow, query, empty = "No files found.", tabs, activeTab }: {
  endpoint: string; title: string; eyebrow: string; query?: string; empty?: string;
  tabs?: { label: string; value: string }[]; activeTab?: string;
}) {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState<number | undefined>(undefined);

  async function load(p = page) {
    setLoading(true); setError("");
    try {
      const sep = endpoint.includes("?") ? "&" : "?";
      const res = await fetch(`${endpoint}${sep}page=${p}`, { cache: "no-store" });
      const data = (await res.json()) as ApiEnvelope<FileItem[]>;
      if (!data.ok || !Array.isArray(data.data)) throw new Error(data.error || "Could not load files");
      setFiles(data.data);
      setPage(data.page || p);
      setTotalPages(Math.max(1, data.totalPages || 1));
      setTotal(data.total);
    } catch (e) { const errMsg = e instanceof Error ? e.message : "Provider unavailable"; setError(errMsg); sileo.error({ title: "Could not load files", description: errMsg }); }
    finally { setLoading(false); }
  }
  useEffect(() => { setPage(1); void load(1); }, [endpoint]);

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    if (!f) return files;
    return files.filter((x) => `${x.name} ${x.category || ""} ${x.uploader || ""}`.toLowerCase().includes(f));
  }, [files, filter]);

  return (
    <section className="section page-section">
      <div className="container">
        <div className="section-head split">
          <div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>Browse public file metadata through the SFileX provider adapter.</p></div>
          <button className="button ghost" onClick={() => void load()} disabled={loading}><RefreshCw size={15} className={loading ? "spin" : ""}/> Refresh</button>
        </div>
        {activeTab && <DiscoveryTabs tabs={tabs} activeTab={activeTab} defaultValue={query} />}
        <div className="list-toolbar">
          <div className="toolbar-search"><Search size={15}/><input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter loaded results…" /></div>
          {query && <div className="query-pill">Query · {query}</div>}
          <div className="toolbar-count">{loading ? "Loading" : total !== undefined ? `${total.toLocaleString()} total · page ${page} of ${totalPages.toLocaleString()}` : `${shown.length} result${shown.length === 1 ? "" : "s"}`}</div>
        </div>
        {error && <div className="alert error">{error}. You can still use the UI in demo mode with <code>SFILE_DEMO=1</code>.</div>}
        {loading ? <div className="skeleton-list">{[1,2,3,4,5].map(i => <div className="skeleton-file" key={i}><span/><span/><span/></div>)}</div> : shown.length ? <div className="file-list">{shown.map((file) => <FileCard file={file} key={file.short}/>)}</div> : <div className="empty-state"><div className="empty-icon"><Search size={20}/></div><h2>{empty}</h2><p>Try another keyword or switch to Latest and Trending.</p></div>}
        {totalPages > 1 && <div className="pager">
          <button className="button ghost" onClick={() => void load(page - 1)} disabled={loading || page <= 1}><ChevronLeft size={15}/> Previous</button>
          <span className="pager-info">Page {page} of {totalPages.toLocaleString()}</span>
          <button className="button ghost" onClick={() => void load(page + 1)} disabled={loading || page >= totalPages}>Next <ChevronRight size={15}/></button>
        </div>}
      </div>
    </section>
  );
}
