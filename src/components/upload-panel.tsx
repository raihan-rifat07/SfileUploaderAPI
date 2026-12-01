"use client";

import { useMemo, useRef, useState } from "react";
import { CheckCircle2, Copy, FileUp, LoaderCircle, ShieldCheck, Sparkles, UploadCloud, X } from "lucide-react";
import { sileo } from "sileo";
import { md5File } from "@/src/lib/md5";
import { validateUpload } from "@/src/lib/upload-config";
import { buildIdentifier } from "@/src/lib/upload-config";

// Live guest limit from the provider's own upload config (250 MB).
// The marketing copy says 100 MB; the enforced config is 250 MB.
const MAX = 262144000;
const CHUNK = 1024 * 1024;

type Stage = "idle" | "hashing" | "checking" | "uploading" | "done" | "error";

export function UploadPanel() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [description, setDescription] = useState("");
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [url, setUrl] = useState("");
  const [dragging, setDragging] = useState(false);

  const busy = stage === "hashing" || stage === "checking" || stage === "uploading";
  const label = useMemo(() => ({ idle: "Ready to upload", hashing: "Preparing integrity hash…", checking: "Checking for duplicates…", uploading: "Uploading securely…", done: "Upload completed", error: "Upload stopped" }[stage]), [stage]);

  function choose(next: File | null) {
    if (!next) return;
    setUrl(""); setMessage("");
    if (next.size > MAX) { setStage("error"); setMessage("This guest-upload profile is capped at 250 MB."); sileo.error({ title: "File too large", description: "This guest-upload profile is capped at 250 MB." }); return; }
    const blocked = validateUpload(next.name, "");
    if (blocked) { setStage("error"); setMessage(blocked); sileo.error({ title: "File blocked", description: blocked }); return; }
    setFile(next); setStage("idle"); setProgress(0);
  }

  async function startUpload() {
    if (!file || busy) return;
    const blocked = validateUpload(file.name, description);
    if (blocked) { setStage("error"); setMessage(blocked); sileo.error({ title: "File blocked", description: blocked }); return; }
    setStage("hashing"); setProgress(0); setMessage(""); setUrl("");
    try {
      const hash = await md5File(file, (p) => setProgress(Math.round(p * 18)));
      setStage("checking"); setProgress(20);
      const check = await fetch("/api/upload/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hash, filename: file.name }) });
      const checkData = await check.json();
      if (checkData.blocked) throw new Error(checkData.error || "This file cannot be uploaded.");
      if (!checkData.ok && !checkData.skipped) throw new Error(checkData.error || "Duplicate check failed");
      if (checkData.duplicate && checkData.shareUrl) {
        setUrl(checkData.shareUrl); setProgress(100); setStage("done"); setMessage("This file already exists upstream. Reusing the existing share link.");
        sileo.info({ title: "Already on Sfile", description: "This file already exists upstream — reusing the existing share link." });
        return;
      }
      // The provider may normalize the filename (hash-check response).
      const uploadName = typeof checkData.normalizedName === "string" && checkData.normalizedName ? checkData.normalizedName : file.name;

      const total = Math.ceil(file.size / CHUNK);
      const identifier = buildIdentifier(uploadName, file.size);
      setStage("uploading");
      let finalUrl = "";
      for (let i = 1; i <= total; i++) {
        const blob = file.slice((i - 1) * CHUNK, Math.min(i * CHUNK, file.size));
        const checkForm = new FormData();
        checkForm.set("filename", uploadName);
        checkForm.set("fileSize", String(file.size));
        checkForm.set("chunkNumber", String(i));
        checkForm.set("totalChunks", String(total));
        checkForm.set("identifier", identifier);
        checkForm.set("checkOnly", "1");
        const checkRemote = await fetch("/api/upload/chunk", { method: "POST", body: checkForm });
        const remoteState = await checkRemote.json();
        if (remoteState.ok && remoteState.exists) {
          setProgress(20 + Math.round((i / total) * 80));
          continue;
        }
        const form = new FormData();
        form.set("file", blob, uploadName);
        form.set("filename", uploadName);
        form.set("fileHash", hash);
        form.set("description", description);
        form.set("fileSize", String(file.size));
        form.set("chunkNumber", String(i));
        form.set("totalChunks", String(total));
        form.set("identifier", identifier);
        form.set("checkOnly", "0");
        const res = await fetch("/api/upload/chunk", { method: "POST", body: form });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || `Chunk ${i} failed`);
        if (data.shareUrl) finalUrl = data.shareUrl;
        setProgress(20 + Math.round((i / total) * 80));
      }
      setUrl(finalUrl); setStage("done"); setMessage(finalUrl ? "File is ready to share." : "Upload finished, but the provider did not return a public URL.");
      if (finalUrl) sileo.success({ title: "Upload complete", description: "Your file is ready to share.", button: { title: "Copy link", onClick: () => void copy() } });
      else sileo.warning({ title: "Upload finished", description: "The provider did not return a public URL." });
    } catch (e) {
      const errMsg = e instanceof Error ? e.message : "Upload failed";
      setStage("error"); setMessage(errMsg);
      sileo.error({ title: "Upload failed", description: errMsg });
    }
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Share link copied.");
      sileo.success({ title: "Share link copied", description: url });
    } catch {
      sileo.error({ title: "Copy failed", description: "Your browser blocked clipboard access — copy the link from the box below." });
    }
  }

  return (
    <div className="upload-card" id="upload">
      <div className="upload-topline"><div><div className="eyebrow">Guest uploader</div><h2>Drop a file. Get a share link.</h2></div><div className="upload-chip"><ShieldCheck size={14}/> Resume-ready</div></div>
      <p className="upload-sub">Resumable 1 MB chunks, provider-side duplicate detection, retry-friendly requests, and a share URL when Sfile responds.</p>
      <div className={`dropzone${dragging ? " dragging" : ""}${file ? " has-file" : ""}`} onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); choose(e.dataTransfer.files?.[0] || null); }}>
        <input ref={inputRef} hidden type="file" onChange={(e) => choose(e.target.files?.[0] || null)} />
        {file ? <><div className="selected-file"><div className="selected-icon"><FileUp size={18}/></div><div><strong>{file.name}</strong><span>{(file.size / 1024 / 1024).toFixed(2)} MB</span></div><button className="icon-btn light" onClick={() => { setFile(null); setStage("idle"); setProgress(0); setUrl(""); }} aria-label="Remove file"><X size={16}/></button></div></> : <button className="drop-content" onClick={() => inputRef.current?.click()}><div className="drop-icon"><UploadCloud size={23}/></div><strong>Choose a file or drag it here</strong><span>Up to 250 MB in the default guest profile</span></button>}
      </div>
      <div className="upload-fields"><label><span>Description</span><input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={240} placeholder="Add a short note (optional)"/></label><button className="button primary" onClick={() => void startUpload()} disabled={!file || busy}><Sparkles size={16}/>{busy ? <><LoaderCircle size={16} className="spin"/> {label}</> : "Upload file"}</button></div>
      <div className="progress-wrap"><div className="progress-track"><div className="progress-bar" style={{ width: `${progress}%` }}/></div><div className="progress-meta"><span>{label}</span><span>{progress}%</span></div></div>
      {message && <div className={`upload-message ${stage === "error" ? "error" : stage === "done" ? "success" : ""}`}>{stage === "done" ? <CheckCircle2 size={16}/> : stage === "error" ? <X size={16}/> : <ShieldCheck size={16}/>}<span>{message}</span></div>}
      {url && <div className="share-result"><div><span>Share URL</span><a href={url} target="_blank" rel="noreferrer">{url}</a></div><button className="button ghost" onClick={() => void copy()}><Copy size={15}/> Copy</button></div>}
    </div>
  );
}
