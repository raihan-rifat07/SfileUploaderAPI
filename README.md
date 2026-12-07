<!-- ==================== HEADER ==================== -->

<p align="center">
  <img src="./docs/banner.png" alt="SFileX — upload, discover and share files" width="100%">
</p>

<h1 align="center">SFileX</h1>

<p align="center">
  <strong>Upload. Discover. Share.</strong>
</p>

<p align="center">
  A clean, production-oriented TypeScript web layer around SFile-style file hosting — now with four guest upload providers behind one picker.
</p>

<p align="center">
  <a href="https://github.com/raihan-rifat07/SfileUploaderAPI">
    <img src="https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github" alt="GitHub">
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/github/stars/raihan-rifat07/SfileUploaderAPI?style=for-the-badge&logo=github&label=Stars" alt="Stars">
  <img src="https://img.shields.io/github/forks/raihan-rifat07/SfileUploaderAPI?style=for-the-badge&logo=github&label=Forks" alt="Forks">
  <img src="https://img.shields.io/github/issues/raihan-rifat07/SfileUploaderAPI?style=for-the-badge&label=Issues" alt="Issues">
  <img src="https://img.shields.io/github/last-commit/raihan-rifat07/SfileUploaderAPI?style=for-the-badge&label=Last Commit" alt="Last Commit">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15.5.2-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 15.5.2">
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.9">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=111111" alt="React 19">
  <img src="https://img.shields.io/badge/Node.js-20+-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js 20+">
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker ready">
  <img src="https://img.shields.io/badge/Render-Ready-46E3B7?style=flat-square&logo=render&logoColor=111111" alt="Render ready">
</p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#features">Features</a> ·
  <a href="#providers">Providers</a> ·
  <a href="#api-reference">API Reference</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#deploy-on-render">Deployment</a>
</p>

---

> **Live demo:** none linked — the documented URL (`raihan07-sfileuploderapi.onrender.com`) returned 404 on `/` and `/api/health` when checked on 2026-12-01, so no Live Demo button is included until the service is confirmed live. Deploy it yourself with the [Render](#deploy-on-render) section below.

> **Important:** SFileX is an independent client/wrapper and is not the official SFile website, SDK, or API.

## Screenshots

The repository includes a real preview at `public/preview.png` (also the Open Graph image in the app layout):

<p align="center">
  <img src="./public/preview.png" alt="SFileX preview" width="100%">
</p>

## Overview

**SFileX** is a clean, production-oriented TypeScript web layer around SFile-style file hosting.

It combines a Next.js App Router frontend with JSON API routes. The backend parses the provider's public pages, forwards resumable guest uploads, and normalizes everything into one consistent interface — with four guest upload providers (Sfile, UploadKon, tmpfiles, Catbox) behind a single provider picker.

Uploaded file contents are not intentionally stored by SFileX's default upload flow; the upstream provider remains the storage layer.

### Project Highlights

| Component | Technology |
|---|---|
| Framework | Next.js 15.5.2 (App Router) |
| Language | TypeScript 5.9 |
| UI | React 19, Framer Motion, Lucide icons |
| Upload | Flow.js-style resumable chunks (1 MiB, 3 concurrent, 3 retries) |
| Parsing | Cheerio (provider HTML) |
| Providers | Sfile, UploadKon, tmpfiles, Catbox |
| Deployment | Docker, Render-compatible |
| Version | v3.0.0 multiprovider (package.json: 3.0.1) |

## Features

| Area | Capability |
|---|---|
| Upload | Guest upload, no account |
| Upload | Resumable chunk transfer (Sfile, 1 MB chunks, 3 at a time, 3 retries) |
| Upload | MD5/hash duplicate check before uploading |
| Upload | Provider chunk-existence check |
| Upload | 250 MB guest limit (provider config — the marketing copy says 100 MB) |
| Upload | Allowed-extension + banned-word validation (provider rules) |
| Upload | Single-shot guest uploads for UploadKon, tmpfiles, Catbox |
| Discovery | Latest files, trending files, search, categories (live page counts) |
| Discovery | Pagination (`?page=N`, provider totals) |
| Discovery | Public file pages, public user pages (numeric id) |
| Files | SHA-256, APK manifest, ZIP archive contents, 10 related files |
| Files | Report a file (provider form relay) |
| Sharing | First-party `/f/:short` links |
| Download | Provider download flow (`/api/download/:short`) — interstitial URL + countdown + direct/smartlink URLs |
| API | JSON endpoints for every page the UI has |
| Operations | Health endpoint, built-in API documentation (`/docs`) |
| Deployment | Docker, Render-compatible |
| UI | Responsive mobile/desktop, Open Graph preview |

## Providers

v3.0.0 merges uploadkon.ir into the suite and adds two more guest upload mirrors, behind one provider picker in the uploader. Sfile discovery and the chunked Sfile upload are untouched.

| Provider | Guest cap | Retention | Discovery | Verified 2026-11-30 |
|---|---|---|---|---|
| Sfile | 250 MB | No expiry stated for guest files | search/browse/file/user/report | yes (v2.0.0) |
| UploadKon | 100 MB | 15 days | upload only | **no** — live upload returns nothing (see below) |
| tmpfiles | 100 MB | 1 h default (expire 60–172800s) | upload only | yes — upload + direct `/dl/` download byte-identical |
| Catbox | 200 MB | per provider policy | upload only | yes via real-browser web upload; API route per documented API |

Provider registry: `GET /api/providers` returns all four with caps and verification notes (`src/lib/providers.ts`).

UploadKon (Kleeja): `POST https://uploadkon.ir/` with `file` + `submitr=1` + `ajax=1`, `X-Requested-With: XMLHttpRequest`, 10 MB chunks for files over 10 MB, 25 guest extensions, max 25 files. From this VM the POST is blocked (security-system JSON + HTTP 500s); a real-browser check (3 attempts) reached 100/100 progress and then showed nothing in `#messages` — no link, no error. The adapter follows the verified client protocol and is flagged `unverified` in `GET /api/providers` and the UI.

tmpfiles preview pages mint a fresh `/dl/<token>/<id>/<name>` link per view; the server resolves it with retries (the preview GET throws transiently on flaky egress while the upload POST succeeds).

Not added, with reasons: file.io (old API retired 2025, per its own FAQ), 0x0.st (uploads disabled site-wide: "AI botnet spam"), pixeldrain (anonymous upload now needs an API key, 401).

## API Reference

Base URL: your deployment, e.g. `http://localhost:3000`.

### Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Service + provider meta + timestamp. Deploy smoke check. |
| `GET` | `/api/latest` | Recently discovered files, parsed from the provider's latest listing. |
| `GET` | `/api/trending` | Trending/discovered files. |
| `GET` | `/api/search?q=<query>` | Search. Takes exactly `q`. |
| `GET` | `/api/category/<slug>` | Category listing. Slugs: `apk`, `config`, `document`, `image`, `other`. |
| `GET` | `/api/categories` | The five live categories with live page counts. |
| `GET` | `/api/file/<short>` | Full public record: size, MIME, uploader, date, downloads, SHA-256, description, APK manifest, ZIP contents, 10 related files. |
| `GET` | `/api/download/<short>` | Provider download flow: interstitial URL, countdown seconds (usually 6–7), direct/smartlink URLs. |
| `GET` | `/api/user/<numeric-id>` | User profile (level, total downloads, total uploads). |
| `GET` | `/api/user/<numeric-id>/files?page=N` | User file listing. |
| `POST` | `/api/report` | Report a file (relayed to Sfile's public report form). |
| `POST` | `/api/upload/check` | Hash check: `{ hash, filename }` → duplicate or go-ahead. |
| `POST` | `/api/upload/chunk` | One chunk (multipart). Default chunk size 1 MiB. |
| `GET` | `/api/providers` | The four providers with caps and verification notes. |
| `POST` | `/api/upload/provider` | Single-shot guest upload for UploadKon, tmpfiles, Catbox (multipart: `provider`, `file`, `expireSeconds?`). |
| `GET` | `/f/<short>` | First-party share link — 302 to `https://sfile.co/<short>`. |

### `GET /api/health`

```bash
curl http://localhost:3000/api/health
```

```json
{ "ok": true, "service": "SFileX", "provider": { "...": "…" }, "timestamp": "2026-12-01T12:00:00.000Z" }
```

### `GET /api/search`, `/api/latest`, `/api/file/<short>`

```bash
curl "http://localhost:3000/api/search?q=android"
curl "http://localhost:3000/api/latest?page=2"
curl "http://localhost:3000/api/file/EGwOyB1QPYH"
```

### `POST /api/report`

```json
{
  "short": "EGwOyB1QPYH",
  "reportType": "Spam",
  "details": "…",
  "email": "you@example.com"
}
```

Reasons: Copyright infringement, Malware / virus, Spam, Illegal content, Harassment / abuse, Other. The report is forwarded to Sfile's public report form for review.

### `POST /api/upload/check`

```json
{ "hash": "FILE_MD5_HASH", "filename": "example.zip" }
```

The route forwards the hash check to the provider and exposes the normalized share URL when the provider returns a recognizable file link. Duplicate responses: `409 { reason: "duplicate_hash", file_short }` and `2xx { status: "success", duplicate: true, file_name: "… (2).txt" }` (no `file_short`) — both map to `duplicate: true`.

### `POST /api/upload/chunk`

Multipart fields: `file`, `filename`, `fileHash`, `description`, `fileSize`, `chunkNumber`, `totalChunks`, `identifier`, `checkOnly`. Default chunk size 1 MiB. The route forwards chunks to the provider's resumable upload endpoint (`/upload/resume_v1_guest.php`).

### `POST /api/upload/provider`

```bash
curl -F "provider=tmpfiles" -F "file=@photo.png" -F "expireSeconds=86400" http://localhost:3000/api/upload/provider
```

```json
{
  "ok": true,
  "provider": "tmpfiles",
  "shareUrl": "https://tmpfiles.org/dl/…",
  "directUrl": "https://tmpfiles.org/dl/…",
  "pageUrl": "https://tmpfiles.org/…",
  "note": "Uploaded to tmpfiles — deleted after 1440 min."
}
```

`provider=sfile` is rejected here (`400`) — Sfile uses the chunked upload: `POST /api/upload/check` then `/api/upload/chunk`.

### Status codes and errors

| Status | Meaning |
|---|---|
| `200` | OK. |
| `400` | Missing/invalid input (`provider is required`, `file is required`, unknown provider, Sfile sent to the single-shot route). |
| `404` | Unknown short/user on the provider. Note: `/user/<username>` is a 404 on Sfile — user pages use the numeric id. |
| `409` | Hash check: duplicate file (`duplicate_hash`). |
| `502` | Upstream provider request failed. |

Error format:

```json
{ "ok": false, "error": "File exceeds the tmpfiles guest limit of 100 MB." }
```

### cURL examples

```bash
# Health, discovery
curl http://localhost:3000/api/health
curl http://localhost:3000/api/trending
curl http://localhost:3000/api/categories
curl "http://localhost:3000/api/category/apk?page=3"

# File + download flow
curl http://localhost:3000/api/file/EGwOyB1QPYH
curl http://localhost:3000/api/download/EGwOyB1QPYH

# Providers + single-shot upload
curl http://localhost:3000/api/providers
curl -F "provider=catbox" -F "file=@photo.png" http://localhost:3000/api/upload/provider
```

## Custom Share URLs

One of the main SFileX features is the first-party share URL layer. After an upload, the upstream provider can return `https://sfile.co/EGwOyB1QPYH`. SFileX extracts the short identifier (`EGwOyB1QPYH` — it does **not** encode the entire provider URL) and serves it as `https://your-domain/f/EGwOyB1QPYH`, which 302-redirects to the provider URL.

```text
Upload
  │
  ▼
Provider response → https://sfile.co/EGwOyB1QPYH
  │
  ▼
extractShortId() → EGwOyB1QPYH
  │
  ▼
publicShareUrl() → https://your-domain/f/EGwOyB1QPYH
  │
  ▼
GET /f/EGwOyB1QPYH → 302 → https://sfile.co/EGwOyB1QPYH
```

Relevant modules: `src/lib/public-url.ts` (`extractShortId()`, `getPublicUrl()`, `publicShareUrl()`), `src/app/api/upload/check/route.ts`, `src/app/api/upload/chunk/route.ts`. SFileX does not download the provider file and store another copy — the custom route is a lightweight share/redirect layer.

## Upload Lifecycle

```text
Select file → Calculate MD5 → POST /api/upload/check
  → duplicate? yes → share URL immediately
  → no → split into 1 MiB chunks → POST /api/upload/chunk
  → provider upload → extract short ID → first-party share URL /f/<short>
```

## Architecture

```mermaid
flowchart TD
    Browser["Browser\nUpload / Search / Browse / File page"] --> Web["Next.js App Router\nUI + API routes + /f/:short"]
    Web --> Sfile["src/lib/sfile-client.ts\nHTML parsing, upload forwarding,\nhash checks, chunk checks, URL extraction"]
    Web --> Multi["Multiprovider clients\nuploadkon-client / tmpfiles-client /\ncatbox-client + providers registry"]
    Sfile --> UpS["sfile.co\nProvider / Storage"]
    Multi --> UpU["uploadkon.ir"]
    Multi --> UpT["tmpfiles.org"]
    Multi --> UpC["catbox.moe"]
```

The application acts as a web/API layer. Uploaded file contents are not intentionally stored by SFileX's default upload flow; the upstream provider remains the storage layer.

## How the Sfile Adapter Works

v2.0.0 was rebuilt against the live sfile.co pages (logged-out probe, HTML + the home page's own upload JS), keeping the v1 UI unchanged.

- **Listings** (`/latest`, `/trends`, `/category/<slug>`, `/search?q=`, `/user/<id>/files`): 25 cards/page on Latest/Category, 20 on Search. A card is the provider icon (`/icon/smallicon/<ext>.svg`), the filename link, and `"<size> • 30 Nov 2026"` — Trending cards also carry `• Download: N`; other listings do not. Pagination is `Page X of N` with `?page=N`. Live totals on the probe day: Latest 48,697 pages, Trends 7, APK 6,517, Config 23,264, Document 3,625, Image 477, Other 14,591. Search takes exactly `q` (no `keyword` fallback) and reports `"N results for …"`.

- **File pages** (`/<11-char id>`): Indonesian labels, MIME + description, uploader link `/user/<numeric id>`, `Diunggah: 30 November 2026`, `Diunduh: N kali`, SHA-256, APK manifest (app, package, version, code, minimum Android/API), ZIP archive contents (file count, extracted size, first entries), 10 related files, share + report form.

- **Download**: the file page has `#download[data-dw-url][data-wait-seconds]` (5–7s countdown, then the interstitial). The interstitial URL needs the file-page session cookies (`PHPSESSID` + `_v<fileId>`), otherwise it says "Expired Download Link". The interstitial exposes `data-direct-download` (`/download/<fileId>/<userId>/<hash>/<slug>?is=<hash>`) behind a smartlink ad click. A server-side GET of the direct URL just redirects to the file page (verified 3 ways), so SFileX returns the flow data instead of pretending to stream bytes.

- **Users**: `/user/<numeric id>` only — `/user/<username>` is a 404. Profile shows level, total downloads, total uploads; files live at `/user/<id>/files`.

- **Upload** (`window.uploadConfig` on the home page): Flow.js 2.14.1 + SparkMD5, endpoint `/upload/resume_v1_guest.php`, 1 MB chunks, `simultaneousUploads: 3`, `maxChunkRetries: 3`, `maxUploadBytes: 262144000` (**250 MB** — the marketing copy says 100 MB, the enforced config is 250 MB), ~100 allowed extensions and a banned-words list. Hash check is `POST intent=check-hash&file_hash&file_name` → `2xx {status:"success", file_name}` (name may be normalized), `409 {reason:"duplicate_hash", file_short}`, `403 {message, reset_upload}`, network errors fail open. Final chunk returns `{status:"success", share_url}`.

- **Auth / money (not proxied)**: sign-up (`?act=do`, username 4–30 alphanumerics, Gmail/Outlook/Yahoo only, password 8–50, Turnstile + Google sign-in), sign-in (`mail` + `pass`), `/upload` redirects to sign-in when logged out, member payouts are public (DANA/ShopeePay). Sfile has run since Sep 2017 with ~1M files / 800k+ accounts.

Bugs fixed from v1 (all caught by comparing the code against the live pages):

- File detail parsed the wrong fields: uploader/date/downloads/description never matched (Indonesian labels), and the Download button fell back to the file page itself. All now parse from the real selectors.
- `/api/user/<username>` always 404'd — now numeric-id based, with `/files` listing.
- No pagination anywhere — now `?page=N` + totals on every listing.
- Hash-check duplicate detection only handled the 409 shape — the provider also returns 2xx `{status:"success", duplicate:true, file_name:"… (2).txt"}` (with **no** file_short). Both shapes now map to `duplicate: true`.
- Guest limit was 100 MB — now 250 MB from the provider config, with the allowed-extension and banned-word checks the live client enforces.
- Chunk failures killed the upload — now retried up to 3 times.
- MD5 loaded the whole file into memory — now streamed incrementally.
- The provider error path silently returned fake demo files — demo data is now only served with `SFILE_DEMO=1` explicitly set.
- The home hero and the dashboard showed invented numbers — both now show live data only. No `render.yaml` existed — added.

### Operational notes

SFileX parses provider HTML pages using Cheerio. Provider page structure can change independently of this application, so if the provider changes selectors, URLs, upload parameters, or response formats, the adapter in `src/lib/sfile-client.ts` may require maintenance. The upload layer is intentionally separated from the UI so provider-specific changes can be isolated.

### API response philosophy

The API routes expose a normalized application response while retaining the upstream payload where useful for debugging/integration. For example, upload responses can contain:

```json
{
  "ok": true,
  "completed": true,
  "shareUrl": "https://your-domain.example/f/EGwOyB1QPYH",
  "providerUrl": "https://sfile.co/EGwOyB1QPYH"
}
```

The important public-facing value is `shareUrl`; the provider URL remains useful for diagnostics and upstream integration.

## Installation

### Requirements

- Node.js 20+
- npm
- Docker (optional)

### 1. Clone the Repository

```bash
git clone https://github.com/raihan-rifat07/SfileUploaderAPI.git
cd SfileUploaderAPI
```

### 2. Configure Environment

```bash
cp .env.example .env.local
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Development Server

```bash
npm run dev      # http://localhost:3000
```

### Production Build

```bash
npm run typecheck
npm run build
npm start
```

### Docker

```bash
docker build -t sfilex .
docker run -p 3000:3000 -e PUBLIC_URL=https://your-domain.example sfilex
```

## Deploy on Render

The repository includes a Dockerfile suitable for Render.

| Setting | Value |
|---|---|
| Service | `sfilex` (from `render.yaml`) |
| Runtime | Docker |
| Health check | `GET /api/health` |
| Port | `10000` |
| Plan | Free |

Set `PUBLIC_URL` to the Render public URL (or a custom domain — see below). Production checklist: Docker build, Next.js standalone output, Node runtime, public URL configured, provider URL configured, upload endpoint reachable, `/api/health` responding, `/f/<short>` redirect tested.

### Custom domain

The application cannot rename an `onrender.com` hostname from application code. If you attach `files.example.com` to your Render service, configure `PUBLIC_URL=https://files.example.com` — generated links then become `https://files.example.com/f/EGwOyB1QPYH`.

## Configuration

Copy `.env.example` to `.env.local`. Recommended production configuration:

```env
SFILE_BASE_URL=https://sfile.co
SFILE_UPLOAD_URL=https://sfile.co/upload/resume_v1_guest.php

SFILE_MAX_BYTES=262144000
SFILE_CHUNK_SIZE=1048576
SFILE_TIMEOUT_MS=30000

SFILE_DEMO=0
CORS_ORIGIN=*

PUBLIC_URL=https://raihan07-sfileuploderapi.onrender.com
```

| Variable | Default | Description |
|---|---|---|
| `PUBLIC_URL` | (none) | Canonical public URL used to build `/f/<short>` share links. No trailing slash. |
| `SFILE_BASE_URL` | `https://sfile.co` | Provider base URL. |
| `SFILE_UPLOAD_URL` | `https://sfile.co/upload/resume_v1_guest.php` | Resumable upload endpoint. |
| `SFILE_MAX_BYTES` | `262144000` | Guest limit, 250 MB (from the provider config). |
| `SFILE_CHUNK_SIZE` | `1048576` | Chunk size, 1 MiB. |
| `SFILE_TIMEOUT_MS` | `30000` | Upstream timeout (ms). |
| `SFILE_DEMO` | `0` | Demo mode (fake files). Only `1` serves demo data. |

## Project Structure

```text
SFileX/
├── docs/
│   └── banner.png
├── public/
│   ├── favicon.svg
│   ├── icon.svg
│   ├── logo-mark.svg
│   ├── preview.png
│   └── robots.txt
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── categories/
│   │   │   ├── category/[slug]/
│   │   │   ├── download/[short]/
│   │   │   ├── file/[short]/
│   │   │   ├── health/
│   │   │   ├── latest/
│   │   │   ├── providers/
│   │   │   ├── report/
│   │   │   ├── search/
│   │   │   ├── trending/
│   │   │   ├── upload/
│   │   │   │   ├── check/
│   │   │   │   ├── chunk/
│   │   │   │   └── provider/
│   │   │   └── user/[username]/
│   │   │       └── files/
│   │   ├── category/[slug]/
│   │   ├── dashboard/
│   │   ├── docs/
│   │   ├── f/[short]/
│   │   ├── file/[short]/
│   │   ├── latest/
│   │   ├── search/
│   │   ├── trending/
│   │   ├── user/[username]/
│   │   │   └── files/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── discovery-tabs.tsx
│   │   ├── file-card.tsx
│   │   ├── file-list.tsx
│   │   ├── site-shell.tsx
│   │   └── upload-panel.tsx
│   ├── lib/
│   │   ├── api.ts
│   │   ├── catbox-client.ts
│   │   ├── demo-data.ts
│   │   ├── format.ts
│   │   ├── md5.ts
│   │   ├── providers.ts
│   │   ├── public-url.ts
│   │   ├── sfile-client.ts
│   │   ├── tmpfiles-client.ts
│   │   ├── upload-config.ts
│   │   └── uploadkon-client.ts
│   └── types/
│       └── index.ts
├── .env.example
├── .dockerignore
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── LICENSE
├── next-env.d.ts
├── next.config.mjs
├── package.json
├── package-lock.json
├── render.yaml
├── tsconfig.json
└── README.md
```

## Security and Abuse Controls

SFileX is a provider-backed public upload interface. For a large public deployment, add an application-level abuse layer. Recommended production controls: request rate limiting, upload concurrency limits, file-size enforcement, MIME/type allowlists, malware scanning, abuse/report workflow, IP throttling, structured logs, request timeouts, upstream failure handling, provider Terms of Service review. The default implementation forwards upload data to the configured provider instead of maintaining a local object-storage copy.

## Limitations

- Direct file bytes cannot be streamed server-side (ad-gated — see the download section above); finish the download in your browser on the provider page.
- Login-only areas (account uploads, earnings, member pages) are not proxied.
- UploadKon live upload is unverified (see [Providers](#providers)).
- Catbox's `/user/api.php` route is implemented from Catbox's documented API and not yet verified from this server — it should work on Render/normal egress (catbox.moe times out from this VM).
- Provider page structure can change and the adapter in `src/lib/sfile-client.ts` is the one place that needs updating when it does.
- SFileX is an independent project — it should not be presented as official SFile, the official Sfile.co SDK, or the official Sfile.co API. Provider behavior, limits, availability, policies, and page structures remain controlled by the upstream service.

### Source and provider references

- SFile homepage: https://sfile.co/
- Search: https://sfile.co/search
- Latest: https://sfile.co/latest
- Trending: https://sfile.co/trends
- Signup: https://sfile.co/signup
- Privacy: https://sfile.co/privacy

## Changelog

### v3.0.0 — multiprovider: UploadKon + tmpfiles + Catbox (2026-11-30)

See [Providers](#providers). New routes: `GET /api/providers`, `POST /api/upload/provider` (multipart: `provider`, `file`, `expireSeconds?` for tmpfiles). Sfile discovery/chunked upload untouched; UI/CSS unchanged apart from the provider pills.

### v2.0.0 — live reverse engineering (2026-11-30)

See [How the Sfile Adapter Works](#how-the-sfile-adapter-works). Rebuilt against the live sfile.co pages; v1 UI unchanged.

### Unreleased

Sileo toasts and gooey search tabs; README link fixes.

## Roadmap

- Confirm UploadKon live upload and the Catbox API route from Render/normal egress, then flip their verification flags.
- More guest mirrors only where the protocol is verifiable and the provider allows guest upload without a key.
- Keep the adapter layer isolated so provider changes stay one-file fixes.

## Testing

There is no automated test suite in this repository (`package.json` has no `test` script). Verify changes with:

```bash
npm run typecheck
npm run build
```

## Contributing

Small, focused PRs: keep the UI as-is unless the change is asked for, keep every provider claim verifiable against the live site, and never present an unverified upload as tested. Run `npm run typecheck` and `npm run build` before opening a PR.

## License
Copyright (C) 2026 Raihan A. (raihan-rifat07).
Licensed under the GNU Affero General Public License v3.0 (AGPL-3.0). See LICENSE for the full text.

---

<p align="center">
  <strong>SFileX</strong>
  <br>
  File sharing, rebuilt as a modern TypeScript web layer.
  <br><br>
  <a href="https://github.com/raihan-rifat07/SfileUploaderAPI">GitHub Repository</a>
  <br>
  <sub>Built with Next.js · TypeScript · React</sub>
</p>
