# Sfile.co — Reverse Engineering Report

**Project:** SFileX (SfileUploaderAPI) v2.0.0 — a Next.js 15 / TypeScript wrapper
around https://sfile.co
**Probe date:** 2026-11-30, logged-out, plain HTTP fetches (python/curl via the
VM egress proxy) + browser inspection of the home-page inline scripts.
**Live site language:** Indonesian (`<html lang="id">`).

Sfile is a public file-hosting site (running since Sep 2017, ~1M files,
800k+ accounts as of Oct 2026, ex-domain sfile.mobi). Guests can upload up
to 250 MB without an account; registered users get earnings/payouts
(DANA/ShopeePay, Rp 5.000–200.000, public payout list on `/memberpayment`).

---

## 1. Page inventory (all verified live)

| Page | URL pattern | Notes |
|---|---|---|
| Home | `/` | Upload widget + trending rail |
| Latest | `/latest?page=N` | 25 cards/page, ~48,698 pages |
| Trends | `/trends?page=N` | 23–25 cards/page, 7 pages; cards carry download counts |
| Search | `/search?q=<q>&page=N` | 20 cards/page; only `q` param; no-result page has its own message |
| Category | `/category/<slug>?page=N` | slugs: `apk`, `config`, `document`, `image`, `other`; 25/page; header shows `Total: N files` (Indonesian dot thousands, e.g. `162.921`) |
| File | `/<11-char id>` | full detail page (see §3) |
| User profile | `/user/<numeric id>` | username URLs are a real 404 |
| User files | `/user/<id>/files?page=N` | 25/page, no dates on cards |
| Latest alias | `/v1/uploads` | same as `/latest` |
| Static | `/about`, `/terms`, `/privacy`, `/dmca`, `/contact` | — |
| Auth | `/signup`, `/login.php`, `/registration.php` → `/signup`, `/upload` → `/signin` when logged out | Turnstile + Google sign-in on signup |
| Member payments | `/memberpayment` | public payout list |

## 2. Listings — card structure

Every listing has exactly **one** `div.divide-y.divide-slate-100` container
(the file list, right after the page `<h1>`). Each card is a `div.group`:

- icon: `https://sfile.co/icon/smallicon/<ext>.svg`
  (exts seen: apk, docx, file, gif, hc, jpg, m3u, pdf, png, rar, txt, zip)
- filename anchor: `https://sfile.co/<11-char id>`
- meta line: `"<size> • 30 Nov 2026"` — **Trending cards also append
  `• Download: N`**; other listings carry no download count.
- The Download button in each card is **commented out** in the HTML on
  Latest/Search/Category pages.

Pagination: text `Page <span>X</span> of <span>N</span>` + `?page=N`.
Per-page counts: Latest/Category/User-files **25**, Search **20**,
Trends 23 on the probe day (varies). Category totals come from the header
`Total: 162.921 files`; search totals from `Showing 1-20 of N results` /
`"N results for "q""`. **Search totals fluctuate between fetches** —
`q=android` read 40 results/2 pages, then 60/3 pages minutes later; the
parser returns whatever the live page says at fetch time.

**File ids are 11 chars** (`WL2wAy8X3DL`, `uoHBQNg7xhg`, `J75DAUkfwMB`),
not 12 — a `{12}` regex returns zero cards. The wrapper allows 7–30 with
a reserved-word exclusion list (search/latest/trends/signup/…).

## 3. File page `/<id>`

Title: `Download <name> (<EXT>, <size>) – sfile.co`. Fields (Indonesian labels):

- MIME + description (from meta description; APKs get a changelog-style
  description, plain files get a generated sentence)
- Uploader anchor `/user/<numeric id>` + category anchor
- `Diunggah: 30 November 2026` (Indonesian month names — parser handles
  EN + ID months), `Diunduh: N kali`
- **SHA-256** row: `Sidik jari unik isi file ini…` — full 64-hex hash
- **APK manifest** rows (only for APKs): `Nama aplikasi:`, `Nama paket:`,
  `Versi: … (kode versi N)`, `Minimal: Android X (API N)`
- **ZIP facts** (only for archives): `Isi arsip: 52.911 file, 9.31 MB
  setelah diekstrak` + ~15 entry paths + `dan N file lainnya`
  (verified on `J75DAUkfwMB`: 52,911 files, 9.31 MB, 52,896 more)
- **Related** — "File Terkait": 10 items, name / size / `Diunduh: N`
  (**no date** on related cards)
- **Report form** — POSTs to
  `https://sfile.co/v1/public-report-file.php` with hidden `csrf_token`,
  `file_id` (numeric), `file_short`, `page_url`, honeypot `website`,
  `report_type` ∈ {Copyright infringement, Malware / virus, Spam,
  Illegal content, Harassment / abuse, Other}, `details`, `email`

Verified samples: APK `uoHBQNg7xhg` (SmartTube, file_id 2533472, user
7112801723577425 "A70n98", SHA-256 `53b0f25b…`), txt `WL2wAy8X3DL`,
zip `J75DAUkfwMB` (SHA-256 `168be8c0…`, 78 downloads).

## 4. Download flow (ad-gated — no server-side bytes)

1. File page `#download` anchor `href="#"` with
   `data-dw-url="https://sfile.co/download/<short>?fid=<base64url>"`
   (`fid` decodes to `<short>&key=F1D259F439A7FE37…` — same key across
   files that day) and `data-wait-seconds` **5–7** (varies per file).
2. The page JS counts down, then sets the anchor href. GET of the dw-url
   **requires the file-page session cookies** (PHPSESSID + `_v<fileId>`);
   without them the provider returns an "Expired Download Link" page.
3. The interstitial `#download` carries
   `data-direct-download="https://sfile.co/download/<fileId>/<userId>/<md5>/<slug>&is=<md5>"`
   (note `&is=`, not `?is=`),
   `data-smartlink="https://r1126.sfile.co/redirect/<short>/download"`,
   and `data-direct-smartlink` = a sowve.com ad. First click opens the
   smartlink + 8s timer; second click / `?auto=1` → direct.
4. **Direct-bytes GET redirects back to the file page in all 3 tested
   variants** (plain, `safe_link_counter` cookie, after `?auto=1`) — the
   ad click is not automatable from the server. Decision: the wrapper's
   `/api/download/<short>` returns flow data only (dwUrl, waitSeconds,
   directUrl, smartlinkUrl, expired) and the UI links the user to the
   provider page to finish the download in their browser.

## 5. Users

- `/user/<numeric id>` only. Profile: `"<name>'s Profile"`, Level
  (e.g. Premium User), Total Downloaded (e.g. `68.980` — Indonesian dot
  thousands), Total Uploads (e.g. `12.435 Files`), "View Files" →
  `/user/<id>/files`.
- Verified: user 7112801723577425 "A70n98", Premium User, 12,435 files,
  68,980 downloads, 498 file pages.

## 6. Upload (guest, resumable)

Home page exposes `window.uploadConfig` + a 34 KB Flow.js inline script:

- Endpoint + hash check: `/upload/resume_v1_guest.php`
- `chunkSize` **1 MiB**, single file, `simultaneousUploads` 3,
  `maxChunkRetries` 3
- **`maxUploadBytes` 262144000 = 250 MB** — the marketing copy says
  100 MB; the config wins.
- ~100 `allowedExtensions` and ~120 `banned` words, vendored verbatim
  into `src/lib/upload-config.ts` (client-side validation mirrors the
  live client; the server re-validates on both check + chunk routes).
- **Hash check** — POST form-urlencoded
  `intent=check-hash&file_hash=<md5>&file_name=<name>`:
  - 2xx `{status:"success", file_name}` → proceed (name may be normalized)
  - 2xx `{status:"success", duplicate:true, file_name:"… (2).txt"}`
    → **duplicate, but with NO `file_short`** — no share URL to reuse
  - 409 `{reason:"duplicate_hash", file_short, file_id}` → duplicate,
    reuse the link
  - 2xx `{status:"error", message, reason, file_short, file_id}` / 403
    `{message, reset_upload}` → blocked, do not upload
  - network error → **fail open** (proceed), like the live client
- **Chunks** — Flow.js multipart with `flow*` params + query `des`,
  `file_hash`, `desired_name`; final response
  `{status:"success", share_url, actions:{upload_more}}`. Flow identifier
  = `size + "-" + name` with chars outside `[0-9a-zA-Z_-]` **removed**.
  Hashing on the live site = SparkMD5 incremental (the wrapper streams
  MD5 the same way, no whole-file buffering).
- Chunk-exists check is a GET with the same `flow*` params (200 = exists).

**Real upload test (2026-11-30):** `SFileX-v2-test-5nxs2zcx.txt`
(124 B, md5 `cb0c77d8…`) uploaded via the local API — provider returned
`share_url https://sfile.co/ZGuwVYjpg8w`, file_id 2533593; the provider
file page confirms `Download SFileX-v2-test-5nxs2zcx.txt (TXT, 124 bytes)`.
Re-checking the same hash then returned `duplicate:true` with the
`(2).txt` name. Guest uploads cannot be deleted — the test file stays
public on sfile.co.

## 7. Auth / money (documented, not proxied)

- Signup form `?act=do`: username 4–30 `[A-Za-z0-9]`, email Gmail /
  Outlook / Yahoo only, password 8–50, Cloudflare Turnstile + Google
  sign-in. Login POST fields `mail` / `pass`.
- Upload screening (from About/Terms): dangerous APK permissions,
  banned-file re-upload and gambling apps are refused.
- Login-only areas (account uploads, earnings, member pages) are **not**
  proxied by the wrapper.

## 8. What the wrapper (v2.0.0) exposes

```
GET  /api/health                      provider meta (250 MB, 1 MiB chunks)
GET  /api/latest?page=N               25/page, page/totalPages
GET  /api/trending?page=N             incl. download counts
GET  /api/search?q=…&page=N           20/page, total/totalPages
GET  /api/category/<slug>?page=N      25/page, Total files header
GET  /api/categories                  5 entries with pages + totals
GET  /api/file/<short>                full detail (§3) + dwUrl/waitSeconds
GET  /api/download/<short>            flow data only (§4), maxDuration 120
GET  /api/user/<numeric id>           profile (level, totals)
GET  /api/user/<id>/files?page=N      paginated user files
POST /api/upload/check                {hash, filename} → ok/duplicate/blocked
POST /api/upload/chunk                Flow chunk, 3× retry, 250 MB cap
POST /api/report                      validates reason list, forwards to provider
GET  /f/<short>                       302 → https://sfile.co/<short>
```

Demo data is served **only** when `SFILE_DEMO=1`; provider errors surface
as errors. `render.yaml` (Docker, healthCheckPath `/api/health`),
`.env.example` with all vars, package version `2.0.0`.

## 9. Bugs found in the v1 zip (all fixed)

- File ids assumed 12 chars → **0 cards everywhere**; live ids are 11.
- Detail parser never matched Indonesian labels (uploader/date/downloads/
  description broken); Download fell back to the file page itself.
- APK manifest: the row matcher grabbed the whole detail card, so
  `appName` contained every row's text — now scoped to `div.px-6.py-3`
  rows (verified: `SmartTube beta`, `org.smarttube.beta`, `32.86`,
  code 2476, Android 4.2 / API 17).
- Hash check only handled the 409 duplicate shape; the 2xx
  `duplicate:true` shape (no `file_short`) was reported as "not
  duplicate" — now both map to `duplicate: true`.
- Guest limit was 100 MB → 250 MB from the provider config; no
  extension/banned-word validation; no chunk retry; whole-file MD5 in RAM.
- Silent fake-demo fallback on any provider error; fake numbers on home
  hero + dashboard; no pagination anywhere; user route used username.
- Related cards rendered `20.60 MB • • apk` (no date on the live site) —
  the card now skips the empty date segment.
- Search totals: page 1 said 40/2 pages, page 2 said 60/3 — verified
  against raw provider HTML both times; the provider's search index
  fluctuates live, not a parser bug.

## 10. Verified test results (2026-11-30, local server)

- `npm run typecheck` ✅, `npm run build` ✅ (17 pages).
- MD5 vs python hashlib: empty, "abc", streamed 5 MB — all identical.
- Listings: latest 25 (48,698 pp), trending 23 w/ downloads 136/116/81,
  search android 20 (page 2: 60 total/3 pp), category apk 25 (6,517 pp,
  total 162,922), config p2 25 (23,264 pp, 581,593), document 25
  (3,625 pp), image 25 (477 pp), other 25 (14,591 pp), no-result query 0.
- File detail: APK (SHA-256, manifest, related 10, dwUrl, wait 5–7s),
  txt, ZIP (52,911-file archive facts); bad short → 404
  `File not found on Sfile`; username user URL → clear 400-style error.
- User: profile + files p1/p2 (25 each, 498 pp, 12,435 total).
- Download flow: dwUrl + directUrl + smartlink extracted, `expired:
  false`, ~5s wait.
- Report: invalid reason → 400, missing short → 400. **No real report
  was submitted** (would spam the provider's moderation queue).
- Upload: real 124 B txt uploaded, provider page confirms, duplicate
  re-check `duplicate:true`; `.exe` rejected (`The .exe file type is
  not allowed by the provider.`); banned word `crack` rejected.
- Playwright UI (desktop + 390px mobile): home, latest (+ Next → page 2),
  file APK/ZIP, user, search, category, docs — **0 JS errors**; related
  meta fixed; Download link → provider page; Report form toggles.
  One failed resource in the VM only: Google Fonts
  (`ERR_TUNNEL_CONNECTION_FAILED` — the VM proxy blocks
  fonts.googleapis.com; system-font fallback renders fine, and it loads
  normally on real internet/Render).

## 11. Known limits

- No server-side download bytes — ad-gated on the provider (§4).
- No login-only areas (account uploads, earnings, member pages).
- Report POST path is code-complete but was **not live-submitted** in
  testing (validation only).
- Provider page structure can change; the adapter is in
  `src/lib/sfile-client.ts`. Search totals fluctuate live (§2).
- The guest test upload `ZGuwVYjpg8w` cannot be deleted (guest uploads
  have no delete path).
