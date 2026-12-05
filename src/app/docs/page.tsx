import { SiteShell } from "@/src/components/site-shell";

const code = `// 1. MD5 the file (streamed, 4 MB slices)
// 2. POST /api/upload/check { hash, filename }
//    -> { duplicate: true, shareUrl }  reuse the link
//    -> { ok: true, normalizedName }   proceed (name may be renamed)
//    -> { blocked: true, error }       do not upload
// 3. Split into 1 MB chunks; for each chunk:
//    - POST /api/upload/chunk (checkOnly=1) to skip existing chunks
//    - POST /api/upload/chunk (multipart: file, fileHash, filename,
//      fileSize, chunkNumber, totalChunks, identifier, description)
//    The final chunk returns { shareUrl }.
const form = new FormData();
form.set("file", chunk, filename);
form.set("fileHash", md5);
form.set("chunkNumber", String(index));
form.set("totalChunks", String(total));

await fetch("/api/upload/chunk", {
  method: "POST",
  body: form
});`;

export default function DocsPage(){return <SiteShell><section className="docs"><div className="container"><div className="section-head"><div><div className="eyebrow">Developer docs</div><h1>One API surface for the whole product.</h1><p>Use the web UI directly, or call the JSON routes from your own apps and bots. Every listing route supports <code>?page=N</code> and returns <code>page</code>, <code>totalPages</code> and <code>total</code>.</p></div></div><div className="docs-layout"><aside className="docs-side"><div className="docs-side-card"><div className="docs-side-title">Routes</div><a className="docs-link active" href="#search">GET /api/search</a><a className="docs-link" href="#latest">GET /api/latest</a><a className="docs-link" href="#trending">GET /api/trending</a><a className="docs-link" href="#categories">GET /api/categories</a><a className="docs-link" href="#file">GET /api/file/:short</a><a className="docs-link" href="#download">GET /api/download/:short</a><a className="docs-link" href="#user">GET /api/user/:id</a><a className="docs-link" href="#report">POST /api/report</a><a className="docs-link" href="#providers">GET /api/providers</a><a className="docs-link" href="#upload">POST /api/upload/check</a><a className="docs-link" href="#upload">POST /api/upload/chunk</a><a className="docs-link" href="#upload">POST /api/upload/provider</a><a className="docs-link" href="#health">GET /api/health</a></div></aside><div className="docs-content">
<div className="doc-block" id="providers"><h2>Providers (multiprovider)</h2><p>Uploads can go to four guest/no-key providers. Only Sfile has public discovery (search, latest, trending, categories, file pages, users, report) — the other three are upload-only mirrors with direct links. <code>GET /api/providers</code> returns each provider with its guest cap, retention, allowed extensions and honest verification status.</p><p>Sfile — 250 MB, resumable 1 MB chunks, duplicate check, ~100 extensions. UploadKon — 100 MB, 25 extensions, files deleted after 15 days (live upload currently produces no result from datacenter egress — see the report). tmpfiles — 100 MB, any type, deleted after 1 hour by default (expire 60–172800s). Catbox — 200 MB, direct files.catbox.moe links (web upload verified in a real browser; the API route is implemented from Catbox&apos;s documented API).</p><div className="endpoint"><span className="method">GET</span><span>/api/providers</span></div><div className="endpoint"><span className="method">POST</span><span>/api/upload/provider</span></div><pre className="code">{`// UploadKon / tmpfiles / Catbox — one multipart POST:
const form = new FormData();
form.set("provider", "tmpfiles"); // or "uploadkon" | "catbox"
form.set("file", file, file.name);
form.set("expireSeconds", "3600"); // tmpfiles only
await fetch("/api/upload/provider", { method: "POST", body: form });
// -> { ok, provider, shareUrl, directUrl?, deleteUrl?, note? }`}</pre></div>
<div className="doc-block" id="search"><h2>Search</h2><p>Searches public Sfile pages server-side and returns normalized file records. The live search takes exactly one parameter, <code>q</code> — <code>/search?q=android&amp;page=2</code>. An empty result is an empty list, not an error.</p><div className="endpoint"><span className="method">GET</span><span>/api/search?q=android</span></div><pre className="code">{`fetch("/api/search?q=android")\n  .then(r => r.json())`}</pre></div>
<div className="doc-block" id="latest"><h2>Latest &amp; Trending</h2><p>These routes map directly to the public discovery pages and normalize cards into a stable FileItem structure — 20 files per page, with the provider&apos;s own page count (Latest is ~48,000 pages). The icon extension comes from the provider&apos;s own <code>/icon/smallicon/&lt;ext&gt;.svg</code>, not a filename guess.</p><div className="endpoint"><span className="method">GET</span><span>/api/latest?page=2</span></div><div className="endpoint"><span className="method">GET</span><span>/api/trending</span></div></div>
<div className="doc-block" id="categories"><h2>Categories</h2><p>Live category slugs are <code>apk</code>, <code>config</code>, <code>document</code>, <code>image</code> and <code>other</code>. <code>/api/categories</code> returns each one with its live page count.</p><div className="endpoint"><span className="method">GET</span><span>/api/categories</span></div><div className="endpoint"><span className="method">GET</span><span>/api/category/apk?page=3</span></div></div>
<div className="doc-block" id="file"><h2>File detail</h2><p>One file page returns the full public record: size, MIME, uploader (with numeric user id), upload date, download count, SHA-256, description, APK manifest fields when the file is an APK, archive contents when it is a ZIP, and 10 related files.</p><div className="endpoint"><span className="method">GET</span><span>/api/file/EGwOyB1QPYH</span></div></div>
<div className="doc-block" id="download"><h2>Download flow</h2><p>Returns the provider&apos;s real download flow: the interstitial URL, the countdown seconds (usually 5–7), and the direct/smartlink URLs. It does not stream file bytes — the final step on Sfile is ad-gated (first click opens the provider smartlink), so the UI hands you to the provider page to finish the download in your browser.</p><div className="endpoint"><span className="method">GET</span><span>/api/download/EGwOyB1QPYH</span></div></div>
<div className="doc-block" id="user"><h2>Users</h2><p>User pages use the provider&apos;s numeric id — <code>/user/&lt;username&gt;</code> is a 404 on Sfile. A file page links the uploader&apos;s numeric profile, which lists their level, total uploads and total downloads. <code>/api/user/:id/files</code> is the paginated file list.</p><div className="endpoint"><span className="method">GET</span><span>/api/user/7112801723577425</span></div><div className="endpoint"><span className="method">GET</span><span>/api/user/7112801723577425/files?page=2</span></div></div>
<div className="doc-block" id="report"><h2>Report a file</h2><p>Forwards a report to Sfile&apos;s public report form. Reasons: Copyright infringement, Malware / virus, Spam, Illegal content, Harassment / abuse, Other.</p><div className="endpoint"><span className="method">POST</span><span>/api/report</span></div><pre className="code">{`fetch("/api/report", { method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ short: "EGwOyB1QPYH",
    reportType: "Spam", details: "..." }) })`}</pre></div>
<div className="doc-block" id="upload"><h2>Resumable upload</h2><p>The live guest uploader is Flow.js (1 MB chunks, MD5 duplicate check, 250 MB guest limit from the provider config, ~100 allowed extensions, a banned-words list). The browser sends 1 MB chunks to Next.js, and Next.js forwards them to the provider. A failed chunk is retried up to 3 times; the hash check fails open when the provider is unreachable.</p><pre className="code">{code}</pre></div>
<div className="doc-block" id="health"><h2>Health</h2><p>Use the health route for a deployment smoke check and to confirm the configured provider endpoint.</p><div className="endpoint"><span className="method">GET</span><span>/api/health</span></div></div>
<div className="doc-block"><h2>Production notes</h2><p>Enable authentication before exposing creator analytics or account mutations. Add rate limiting, abuse/report handling, MIME policy, download headers and provider Terms/ToS review before turning the wrapper into a public multi-user service. Sign-up, sign-in and earnings live on Sfile itself and are intentionally not proxied here.</p></div>
</div></div></div></section></SiteShell>}
