# SFileX

### A TypeScript / Next.js file-sharing interface with resumable uploads, provider-backed discovery, and first-party share URLs.

<p align="center">
  <img src="./public/preview.png" alt="SFileX Preview" width="100%">
</p>

<p align="center">
  <strong>Upload. Discover. Share.</strong><br>
  A clean, production-oriented web layer around SFile-style file hosting.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15.5.2-000000?style=for-the-badge&logo=next.js&logoColor=white">
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=111111">
  <img src="https://img.shields.io/badge/Node.js-20+-339933?style=for-the-badge&logo=node.js&logoColor=white">
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white">
  <img src="https://img.shields.io/badge/Render-Ready-46E3B7?style=for-the-badge&logo=render&logoColor=111111">
</p>

---

## Overview

SFileX is an independent TypeScript web application that provides a polished interface for:

- guest file uploads
- resumable chunked transfers
- provider-side duplicate/hash checks
- latest-file discovery
- trending-file discovery
- search
- category browsing
- public file pages
- public user pages
- API documentation
- health monitoring
- first-party custom share URLs

The application acts as a web/API layer. Uploaded file contents are not intentionally stored by SFileX's default upload flow; the upstream provider remains the storage layer.

> **Important:** SFileX is an independent client/wrapper and is not the official SFile website, SDK, or API.

---

## Preview

The repository includes a visual preview at:

```text
/public/preview.png
```

The same preview is exposed as the Open Graph image by the Next.js application layout, making shared links present a richer social preview.

---

## Core Architecture

```text
                         ┌─────────────────────┐
                         │      Browser        │
                         │                     │
                         │ Upload / Search /   │
                         │ Browse / File Page  │
                         └──────────┬──────────┘
                                    │
                                    ▼
                         ┌─────────────────────┐
                         │    Next.js App       │
                         │     Router/API       │
                         ├─────────────────────┤
                         │ UI                  │
                         │ Discovery Routes    │
                         │ Upload Routes       │
                         │ File Routes         │
                         │ Custom Share Route  │
                         └──────────┬──────────┘
                                    │
                                    ▼
                         ┌─────────────────────┐
                         │  SFileX Provider     │
                         │      Adapter         │
                         ├─────────────────────┤
                         │ HTML parsing         │
                         │ Upload forwarding    │
                         │ Hash checks          │
                         │ Chunk checks         │
                         │ URL extraction      │
                         └──────────┬──────────┘
                                    │
                                    ▼
                         ┌─────────────────────┐
                         │      SFile.co        │
                         │  Provider / Storage   │
                         └─────────────────────┘
```

---

## Feature Matrix

| Area | Capability |
|---|---|
| Upload | Guest upload |
| Upload | Resumable chunk transfer |
| Upload | 1 MB default chunks |
| Upload | MD5/hash duplicate check |
| Upload | Provider chunk-existence check |
| Upload | Retry-friendly upstream requests |
| Upload | 250 MB guest limit (provider config) |
| Upload | Allowed-extension + banned-word validation |
| Discovery | Latest files |
| Discovery | Trending files |
| Discovery | Search |
| Discovery | Categories (live page counts) |
| Discovery | Pagination (`?page=N`, provider totals) |
| Profiles | User file listings (numeric id + `/files`) |
| Files | Public file details |
| Files | SHA-256, APK manifest, ZIP archive contents |
| Files | Related files (10) |
| Files | Report a file (provider form relay) |
| Sharing | First-party `/f/:short` links |
| Download | Provider download flow (`/api/download/:short`) |
| API | JSON endpoints |
| Operations | Health endpoint |
| Deployment | Docker |
| Deployment | Render-compatible |
| UI | Responsive mobile/desktop |
| UI | Open Graph preview |
| Docs | Built-in API documentation |

---

# Custom Share URL System

One of the main SFileX features is the first-party share URL layer.

### Provider URL

After an upload, the upstream provider can return:

```text
https://sfile.co/EGwOyB1QPYH
```

SFileX converts the provider URL into:

```text
https://raihan07-sfileuploderapi.onrender.com/f/EGwOyB1QPYH
```

The important part is that SFileX extracts the actual short identifier:

```text
EGwOyB1QPYH
```

It does **not** encode the entire provider URL.

### Request flow

```text
Upload
  │
  ▼
Provider response
  │
  └── https://sfile.co/EGwOyB1QPYH
              │
              ▼
      extractShortId()
              │
              ▼
          EGwOyB1QPYH
              │
              ▼
      publicShareUrl()
              │
              ▼
https://your-domain/f/EGwOyB1QPYH
```

Opening the custom link:

```text
GET /f/EGwOyB1QPYH
```

returns a redirect to:

```text
https://sfile.co/EGwOyB1QPYH
```

### Why this design?

SFileX does not need to download the provider file and store another copy. The custom route works as a lightweight share/redirect layer.

---

# Fixed Upload URL Pipeline

The current upload pipeline uses three relevant modules:

```text
src/lib/public-url.ts
        │
        ├── extractShortId()
        ├── getPublicUrl()
        └── publicShareUrl()
                 │
                 ▼
src/app/api/upload/check/route.ts
                 │
                 ▼
src/app/api/upload/chunk/route.ts
```

### `extractShortId()`

Accepts a provider URL such as:

```text
https://sfile.co/EGwOyB1QPYH
```

and extracts:

```text
EGwOyB1QPYH
```

### `publicShareUrl()`

Builds:

```text
https://raihan07-sfileuploderapi.onrender.com/f/EGwOyB1QPYH
```

### Invalid result that is now avoided

The previous implementation could generate:

```text
/f/https%3A%2F%2Fsfile.co%2FEGwOyB1QPYH
```

which is invalid because `/f/:short` expects the SFile identifier, not the complete URL.

---

# API Reference

Base URL:

```text
https://raihan07-sfileuploderapi.onrender.com
```

## Health

```http
GET /api/health
```

Example:

```bash
curl https://raihan07-sfileuploderapi.onrender.com/api/health
```

---

## Latest

```http
GET /api/latest
```

Returns recently discovered files parsed from the provider's latest listing.

---

## Trending

```http
GET /api/trending
```

Returns trending/discovered files.

---

## Search

```http
GET /api/search?q=<query>
```

Example:

```text
/api/search?q=android
```

---

## Category

```http
GET /api/category/<slug>
```

Example:

```text
/api/category/apk
```

---

## File

```http
GET /api/file/<short>
```

Example:

```text
/api/file/EGwOyB1QPYH
```

Returns the full public record: size, MIME, uploader (numeric user id),
upload date, download count, SHA-256, description, APK manifest fields,
ZIP archive contents, and 10 related files.

---

## Download flow

```http
GET /api/download/<short>
```

Returns the provider's real download flow: the interstitial URL, the
countdown seconds (usually 6–7), and the direct/smartlink URLs. It does
not stream file bytes — the final step on Sfile is ad-gated (first click
opens the provider smartlink), so finish the download in your browser
on the provider page.

---

## User

```http
GET /api/user/<numeric-id>
GET /api/user/<numeric-id>/files?page=N
```

User pages use the provider's numeric id — `/user/<username>` is a 404
on Sfile. Example:

```text
/api/user/7112801723577425
```

---

## Categories

```http
GET /api/categories
```

Returns the five live categories (`apk`, `config`, `document`, `image`,
`other`) with their live page counts.

---

## Report a file

```http
POST /api/report
```

Body:

```json
{
  "short": "EGwOyB1QPYH",
  "reportType": "Spam",
  "details": "…",
  "email": "you@example.com"
}
```

Reasons: Copyright infringement, Malware / virus, Spam, Illegal content,
Harassment / abuse, Other. The report is forwarded to Sfile's public
report form for review.

---

## Upload Hash Check

```http
POST /api/upload/check
```

Body:

```json
{
  "hash": "FILE_MD5_HASH",
  "filename": "example.zip"
}
```

The route forwards the hash check to the provider and exposes the normalized share URL when the provider returns a recognizable file link.

---

## Upload Chunk

```http
POST /api/upload/chunk
```

Multipart fields include:

```text
file
filename
fileHash
description
fileSize
chunkNumber
totalChunks
identifier
checkOnly
```

The default chunk size is:

```text
1 MiB
```

The route forwards chunks to the provider's resumable upload endpoint.

---

## Custom Share

```http
GET /f/<short>
```

Example:

```text
https://raihan07-sfileuploderapi.onrender.com/f/EGwOyB1QPYH
```

Response behavior:

```text
302 → https://sfile.co/EGwOyB1QPYH
```

---

# Upload Lifecycle

```text
┌──────────────┐
│ Select File  │
└──────┬───────┘
       ▼
┌──────────────┐
│ Calculate MD5│
└──────┬───────┘
       ▼
┌─────────────────────┐
│ /api/upload/check   │
└─────────┬───────────┘
          │
     duplicate?
       /     \
     yes      no
      │        │
      │        ▼
      │   Split into
      │   1 MiB chunks
      │        │
      │        ▼
      │   /api/upload/chunk
      │        │
      │        ▼
      │   Provider upload
      │        │
      │        ▼
      │   Extract short ID
      │        │
      └────────┴───────┐
                       ▼
             First-party share URL
                       │
                       ▼
        /f/<provider-short-id>
```

---

# Environment Variables

Copy:

```bash
cp .env.example .env.local
```

Recommended production configuration:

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

### `PUBLIC_URL`

This is the canonical public URL used to create custom share links.

For example:

```env
PUBLIC_URL=https://raihan07-sfileuploderapi.onrender.com
```

produces:

```text
https://raihan07-sfileuploderapi.onrender.com/f/EGwOyB1QPYH
```

Do not add a trailing slash.

---

# Custom Domain

The application cannot rename an `onrender.com` hostname from application code.

If you attach:

```text
files.example.com
```

to your Render service, configure:

```env
PUBLIC_URL=https://files.example.com
```

Then generated links become:

```text
https://files.example.com/f/EGwOyB1QPYH
```

---

# Project Structure

```text
SFileX/
│
├── public/
│   ├── favicon.svg
│   ├── icon.svg
│   ├── logo-mark.svg
│   ├── preview.png
│   └── robots.txt
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── category/[slug]/
│   │   │   ├── file/[short]/
│   │   │   ├── health/
│   │   │   ├── latest/
│   │   │   ├── search/
│   │   │   ├── trending/
│   │   │   ├── upload/
│   │   │   │   ├── check/
│   │   │   │   └── chunk/
│   │   │   └── user/[username]/
│   │   │
│   │   ├── category/[slug]/
│   │   ├── dashboard/
│   │   ├── docs/
│   │   ├── f/[short]/
│   │   ├── file/[short]/
│   │   ├── latest/
│   │   ├── search/
│   │   ├── trending/
│   │   ├── user/[username]/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   │
│   ├── components/
│   │   ├── file-card.tsx
│   │   ├── file-list.tsx
│   │   ├── site-shell.tsx
│   │   └── upload-panel.tsx
│   │
│   ├── lib/
│   │   ├── api.ts
│   │   ├── demo-data.ts
│   │   ├── format.ts
│   │   ├── public-url.ts
│   │   └── sfile-client.ts
│   │
│   └── types/
│
├── Dockerfile
├── docker-compose.yml
├── next.config.mjs
├── package.json
├── .env.example
└── README.md
```

---

# Installation

## Requirements

- Node.js 20+
- npm
- Docker (optional)
- A reachable SFile provider endpoint

Install dependencies:

```bash
npm install
```

Create environment file:

```bash
cp .env.example .env.local
```

Start development:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

---

# Production Build

Run the TypeScript check:

```bash
npm run typecheck
```

Build:

```bash
npm run build
```

Start:

```bash
npm start
```

---

# Docker

Build:

```bash
docker build -t sfilex .
```

Run:

```bash
docker run \
  -p 3000:3000 \
  -e PUBLIC_URL=https://your-domain.example \
  sfilex
```

The application is designed for standalone Next.js deployment.

---

# Render Deployment

The repository includes a Dockerfile suitable for Render.

Recommended configuration:

```text
Runtime: Docker
Port: 10000
```

Set:

```env
PUBLIC_URL=https://raihan07-sfileuploderapi.onrender.com
```

Render's public URL should be used as the value unless a custom domain is attached.

### Production checklist

```text
[✓] Docker build
[✓] Next.js standalone output
[✓] Node runtime
[✓] Public URL configured
[✓] Provider URL configured
[✓] Upload endpoint reachable
[✓] /api/health responding
[✓] /f/<short> redirect tested
```

---

# Security & Abuse Controls

SFileX is a provider-backed public upload interface. For a large public deployment, add an application-level abuse layer.

Recommended production controls:

- request rate limiting
- upload concurrency limits
- file-size enforcement
- MIME/type allowlists
- malware scanning
- abuse/report workflow
- IP throttling
- structured logs
- request timeouts
- upstream failure handling
- provider Terms of Service review

The default implementation forwards upload data to the configured provider instead of maintaining a local object-storage copy.

---

# Design System

The UI uses a restrained editorial interface with:

- pill navigation
- rounded cards
- high-contrast typography
- responsive layouts
- compact metadata
- explicit upload states
- mobile-first interaction patterns
- clean monochrome surfaces
- lightweight motion
- dedicated API documentation
- Open Graph preview metadata

The visual language is inspired by the supplied TempMail-style interface direction while maintaining an independent SFileX identity.

---

# Browser / UX Flow

### Upload

```text
Landing
  ↓
Upload panel
  ↓
File selection
  ↓
Hash calculation
  ↓
Duplicate check
  ↓
Chunk upload
  ↓
Provider response
  ↓
Custom share URL
```

### Discovery

```text
Latest
Trending
Search
Category
User
   │
   ▼
File card
   │
   ▼
File detail
   │
   ▼
Share / Download
```

---

# Operational Notes

SFileX parses provider HTML pages using Cheerio. Provider page structure can change independently of this application.

Therefore:

```text
SFileX UI/API
      │
      │ parser assumptions
      ▼
Provider HTML
```

If the provider changes selectors, URLs, upload parameters, or response formats, the adapter in:

```text
src/lib/sfile-client.ts
```

may require maintenance.

The upload layer is intentionally separated from the UI so provider-specific changes can be isolated.

---

# API Response Philosophy

The API routes expose a normalized application response while retaining the upstream payload where useful for debugging/integration.

For example, upload responses can contain:

```json
{
  "ok": true,
  "completed": true,
  "shareUrl": "https://your-domain.example/f/EGwOyB1QPYH",
  "providerUrl": "https://sfile.co/EGwOyB1QPYH"
}
```

The important public-facing value is:

```text
shareUrl
```

The provider URL remains useful for diagnostics and upstream integration.

---

# Independent Project Notice

SFileX is an independent software project.

It should not be presented as:

```text
Official SFile
Official Sfile.co SDK
Official Sfile.co API
```

Provider behavior, limits, availability, policies, and page structures remain controlled by the upstream service.

---

# Source & Provider References

- SFile homepage: https://sfile.co/
- Search: https://sfile.co/search
- Latest: https://sfile.co/latest
- Trending: https://sfile.co/trends
- Signup: https://sfile.co/signup
- Privacy: https://sfile.co/privacy

These references are included for provider context and integration awareness.

---

# v2.0.0 — live reverse engineering (2026-11-30)

v2.0.0 was rebuilt against the live sfile.co pages (logged-out probe,
HTML + the home page's own upload JS), keeping the v1 UI unchanged.
Full notes: [`sfile-reverse-engineering.md`](./sfile-reverse-engineering.md).

What the live site actually does:

- **Listings** (`/latest`, `/trends`, `/category/<slug>`, `/search?q=`,
  `/user/<id>/files`): 25 cards/page on Latest/Category, 20 on Search.
  A card is the provider icon (`/icon/smallicon/<ext>.svg`), the
  filename link, and `"<size> • 30 Nov 2026"` — Trending cards also
  carry `• Download: N`; other listings do not.
  Pagination is `Page X of N` with `?page=N`. Live totals on the probe
  day: Latest 48,697 pages, Trends 7, APK 6,517, Config 23,264,
  Document 3,625, Image 477, Other 14,591. Search takes exactly `q`
  (no `keyword` fallback) and reports `"N results for …"`.
- **File pages** (`/<11-char id>`): Indonesian labels, MIME + description,
  uploader link `/user/<numeric id>`, `Diunggah: 30 November 2026`,
  `Diunduh: N kali`, SHA-256, APK manifest (app, package, version, code,
  minimum Android/API), ZIP archive contents (file count, extracted size,
  first entries), 10 related files, share + report form.
- **Download**: the file page has `#download[data-dw-url][data-wait-seconds]`
  (5–7s countdown, then the interstitial). The interstitial URL needs the
  file-page session cookies (`PHPSESSID` + `_v<fileId>`), otherwise it
  says "Expired Download Link". The interstitial exposes
  `data-direct-download` (`/download/<fileId>/<userId>/<hash>/<slug>?is=<hash>`)
  behind a smartlink ad click. A server-side GET of the direct URL just
  redirects to the file page (verified 3 ways), so SFileX returns the flow
  data instead of pretending to stream bytes.
- **Users**: `/user/<numeric id>` only — `/user/<username>` is a 404.
  Profile shows level, total downloads, total uploads; files live at
  `/user/<id>/files`.
- **Upload** (`window.uploadConfig` on the home page): Flow.js 2.14.1 +
  SparkMD5, endpoint `/upload/resume_v1_guest.php`, 1 MB chunks,
  `simultaneousUploads: 3`, `maxChunkRetries: 3`,
  `maxUploadBytes: 262144000` (**250 MB** — the marketing copy says
  100 MB, the enforced config is 250 MB), ~100 allowed extensions and a
  banned-words list. Hash check is
  `POST intent=check-hash&file_hash&file_name` → `2xx {status:"success",
  file_name}` (name may be normalized), `409 {reason:"duplicate_hash",
  file_short}`, `403 {message, reset_upload}`, network errors fail open.
  Final chunk returns `{status:"success", share_url}`.
- **Auth / money (not proxied)**: sign-up (`?act=do`, username 4–30
  alphanumerics, Gmail/Outlook/Yahoo only, password 8–50, Turnstile +
  Google sign-in), sign-in (`mail` + `pass`), `/upload` redirects to
  sign-in when logged out, member payouts are public (DANA/ShopeePay).
  Sfile has run since Sep 2017 with ~1M files / 800k+ accounts.

Bugs fixed from v1 (all caught by comparing the code against the live pages):

- File detail parsed the wrong fields: uploader/date/downloads/description
  never matched (Indonesian labels), and the Download button fell back to
  the file page itself. All now parse from the real selectors.
- `/api/user/<username>` always 404'd — now numeric-id based, with
  `/files` listing.
- No pagination anywhere — now `?page=N` + totals on every listing.
- Hash-check duplicate detection only handled the 409 shape — the provider
  also returns 2xx `{status:"success", duplicate:true, file_name:"… (2).txt"}`
  (with **no** file_short). Both shapes now map to `duplicate: true`.
- Guest limit was 100 MB — now 250 MB from the provider config, with the
  allowed-extension and banned-word checks the live client enforces.
- Chunk failures killed the upload — now retried up to 3 times.
- MD5 loaded the whole file into memory — now streamed incrementally.
- The provider error path silently returned fake demo files — demo data
  is now only served with `SFILE_DEMO=1` explicitly set.
- The home hero and the dashboard showed invented numbers — both now
  show live data only. No `render.yaml` existed — added.

Known limits: direct file bytes cannot be streamed server-side (ad-gated,
see above); login-only areas (account uploads, earnings, member pages)
are not proxied; provider page structure can change and the adapter in
`src/lib/sfile-client.ts` is the one place that needs updating when it does.

---

# License

See [`LICENSE`](./LICENSE).

---

<p align="center">
  <strong>SFileX</strong><br>
  <sub>File sharing, rebuilt as a modern TypeScript web layer.</sub>
</p>
