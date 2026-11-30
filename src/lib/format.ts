export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unit = units[0];
  for (let i = 0; i < units.length - 1 && value >= 1024; i++) {
    value /= 1024;
    unit = units[i + 1];
  }
  return `${value.toFixed(value >= 100 ? 0 : value >= 10 ? 1 : 2)} ${unit}`;
}

export function safeText(input: string | undefined | null): string {
  return (input ?? "").replace(/\s+/g, " ").trim();
}

export function categoryFromName(name: string): string {
  const ext = name.toLowerCase().split(".").pop() || "";
  if (["apk", "xapk", "apks"].includes(ext)) return "apk";
  if (["hc", "dark", "ehi", "hat", "ovpn", "conf", "json"].includes(ext)) return "config";
  if (["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp"].includes(ext)) return "image";
  if (["pdf", "txt", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "csv"].includes(ext)) return "document";
  return "other";
}

export function parseSizeBytes(text: string): number | undefined {
  const m = text.match(/([\d.,]+)\s*(bytes|B|KB|MB|GB|TB)/i);
  if (!m) return undefined;
  const n = Number(m[1].replace(/,/g, ""));
  if (!Number.isFinite(n)) return undefined;
  const unit = m[2].toUpperCase();
  if (unit === "BYTES" || unit === "B") return Math.round(n);
  const pow = { KB: 1, MB: 2, GB: 3, TB: 4 }[unit as "KB" | "MB" | "GB" | "TB"] ?? 0;
  return Math.round(n * 1024 ** pow);
}

const MONTHS: Record<string, number> = {
  jan: 0, january: 0, januari: 0, feb: 1, february: 1, februari: 1, mar: 2, march: 2, maret: 2,
  apr: 3, april: 3, may: 4, mei: 4, jun: 5, june: 5, juni: 5, jul: 6, july: 6, juli: 6,
  aug: 7, august: 7, agustus: 7, sep: 8, sept: 8, september: 8, oct: 9, october: 9, oktober: 9,
  nov: 10, november: 10, dec: 11, december: 11, desember: 11
};

// Live dates are "30 Nov 2026" in listings and "30 November 2026" on
// file pages (Indonesian month names). Returns an ISO date or undefined.
export function parseIdDate(text: string): string | undefined {
  const m = text.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (!m) return undefined;
  const month = MONTHS[m[2].toLowerCase()];
  if (month === undefined) return undefined;
  const d = new Date(Date.UTC(Number(m[3]), month, Number(m[1])));
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10);
}

export function initials(name: string): string {
  const clean = safeText(name).replace(/\.[^.]+$/, "");
  const parts = clean.split(/[\s_-]+/).filter(Boolean);
  return (parts.slice(0, 2).map((p) => p[0]).join("") || "FX").toUpperCase();
}
