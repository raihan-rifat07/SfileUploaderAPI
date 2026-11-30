"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Cloud, RefreshCw, Server, ShieldCheck, UploadCloud } from "lucide-react";
import { SiteShell } from "@/src/components/site-shell";

// No fake analytics here — the old dashboard showed invented numbers
// (128 files, 8.4K downloads…). This page shows the live deployment
// status from /api/health and the real provider configuration.
export default function DashboardPage(){
  const [health,setHealth]=useState<{ok?:boolean;service?:string;provider?:Record<string,string>;timestamp?:string;error?:string}|null>(null);
  const [loading,setLoading]=useState(true);
  async function load(){setLoading(true);try{const r=await fetch("/api/health",{cache:"no-store"});setHealth(await r.json())}catch(e){setHealth({error:e instanceof Error?e.message:"Health check failed"})}finally{setLoading(false)}}
  useEffect(()=>{void load()},[]);
  const p = health?.provider || {};
  return <SiteShell><section className="creator"><div className="container"><div className="section-head split"><div><div className="eyebrow">Creator workspace</div><h1>Control the share layer.</h1><p>Live deployment status — no invented stats. Creator earnings and account analytics live on Sfile itself (sign-in required there).</p></div><Link href="/#upload" className="button primary"><UploadCloud size={16}/> New upload</Link></div>
  <div className="dashboard-grid">
    <div className="stat-card"><small>Service</small><strong>{loading?"…":(health?.ok?"Healthy":"Down")}</strong><div className="stat-trend">{health?.service || "SFileX"}</div></div>
    <div className="stat-card"><small>Provider</small><strong>Sfile</strong><div className="stat-trend">{p.baseUrl || "https://sfile.co"}</div></div>
    <div className="stat-card"><small>Guest limit</small><strong>{p.maxGuest || "250 MB"}</strong><div className="stat-trend">per file, provider config</div></div>
    <div className="stat-card"><small>Chunk size</small><strong>{p.chunkSize || "1 MB"}</strong><div className="stat-trend">resumable Flow.js upload</div></div>
  </div>
  <div className="dashboard-main"><div className="panel"><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div><h3>Live status</h3><p style={{fontSize:11,color:"var(--muted)",marginTop:4}}>{health?.timestamp ? `Checked ${health.timestamp}` : "Checking /api/health…"}</p></div><button className="button ghost" onClick={()=>void load()} disabled={loading}><RefreshCw size={15} className={loading?"spin":""}/> Refresh</button></div>{health?.error ? <div className="alert error" style={{marginTop:14}}>{health.error}</div> : <div className="description-box"><span className="mono">GET /api/health</span><br/>Provider: {p.baseUrl}<br/>Upload endpoint: {p.uploadUrl}<br/>Guest limit: {p.maxGuest} · Chunk: {p.chunkSize}</div>}</div>
  <div className="panel"><h3>Deployment checklist</h3><div className="checklist"><div className="check"><CheckCircle2 size={16}/><div><strong>Provider adapter configured</strong><span>Set SFILE_BASE_URL and upload URL.</span></div></div><div className="check"><ShieldCheck size={16}/><div><strong>Guest limit enforced</strong><span>Default browser flow uses 250 MB max (provider config).</span></div></div><div className="check"><Server size={16}/><div><strong>API proxy healthy</strong><span>Use /api/health for a deployment smoke test.</span></div></div><div className="check"><Cloud size={16}/><div><strong>Public discovery enabled</strong><span>Latest, trending, category and search routes are wired, with pagination.</span></div></div></div></div></div>
  <div className="panel" style={{marginTop:12}}><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><div><h3>Included workflow</h3><p style={{fontSize:11,color:"var(--muted)",marginTop:4}}>Upload → duplicate check → resumable chunks → share URL → public file page.</p></div><div style={{display:"flex",gap:7,flexWrap:"wrap"}}><span className="mini-badge">File index</span><span className="mini-badge">Download flow</span><span className="mini-badge">Share actions</span><span className="mini-badge">Report a file</span></div></div></div></div></section></SiteShell>}
