const DEFAULT_PUBLIC_URL = "https://raihan07-sfileuploderapi.onrender.com";

export function getPublicUrl() {
  const value = String(process.env.PUBLIC_URL || DEFAULT_PUBLIC_URL).trim();
  return value.replace(/\/$/, "");
}

export function extractShortId(providerUrl: string | undefined) {
  if (!providerUrl) return undefined;

  const value = String(providerUrl).trim();

  try {
    const url = new URL(value);
    const match = url.pathname.match(/\/([A-Za-z0-9_-]{7,40})\/?$/);
    return match?.[1];
  } catch {
    const match = value.match(/(?:sfile\.co|^)(?:\/|:)?([A-Za-z0-9_-]{7,40})\/?$/i);
    return match?.[1];
  }
}

export function publicShareUrl(providerUrl: string | undefined) {
  const shortId = extractShortId(providerUrl);
  if (!shortId) return undefined;
  return `${getPublicUrl()}/f/${shortId}`;
}
