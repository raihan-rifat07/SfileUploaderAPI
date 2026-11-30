export type FileCategory = "apk" | "config" | "document" | "image" | "other";

export interface FileItem {
  id: string;
  short: string;
  name: string;
  size: string;
  sizeBytes?: number;
  date: string;
  dateIso?: string;
  downloads?: number;
  category?: FileCategory | string;
  url: string;
  uploader?: string;
  mime?: string;
  /** live icon extension from /icon/smallicon/<ext>.svg, e.g. "apk" */
  icon?: string;
}

export interface ApkInfo {
  appName?: string;
  packageName?: string;
  version?: string;
  versionCode?: number;
  minAndroid?: string;
  minApi?: number;
}

export interface ArchiveInfo {
  fileCount?: number;
  extractedSize?: string;
  /** first entries listed on the file page (live shows ~15) */
  entries: string[];
  moreCount?: number;
}

export interface FileDetail extends FileItem {
  description?: string;
  viewUrl: string;
  /** Provider file page. Direct bytes are ad-gated on sfile.co, so the
   *  download button opens the provider page (real countdown there). */
  downloadUrl: string;
  /** Provider download interstitial URL (/download/<short>?fid=...). */
  dwUrl?: string;
  /** Seconds the provider counts down before enabling the download. */
  waitSeconds?: number;
  userId?: string;
  uploaderUrl?: string;
  categorySlug?: string;
  sha256?: string;
  /** numeric file id used by the provider report form */
  fileId?: string;
  /** CSRF token from the provider report form on the file page */
  reportCsrf?: string;
  apk?: ApkInfo;
  archive?: ArchiveInfo;
  related?: FileItem[];
}

export interface UserProfile {
  username: string;
  /** numeric provider user id — /user/<username> is a 404 on sfile.co */
  userId: string;
  level?: string;
  totalDownloaded?: number;
  totalFiles?: number;
  files: FileItem[];
  profileUrl: string;
  filesUrl?: string;
}

export interface ListingResult {
  files: FileItem[];
  page: number;
  totalPages: number;
  total?: number;
}

export interface DownloadFlow {
  short: string;
  dwUrl: string;
  waitSeconds: number;
  directUrl?: string;
  smartlinkUrl?: string;
  expired: boolean;
  note: string;
}

export interface CategoryInfo {
  slug: string;
  label: string;
  pages: number;
  total?: number;
}

export interface ApiEnvelope<T> {
  ok: boolean;
  source: "sfile" | "demo" | "cache";
  data?: T;
  error?: string;
  page?: number;
  totalPages?: number;
  total?: number;
}

export interface UploadResult {
  ok: boolean;
  duplicate?: boolean;
  shareUrl?: string;
  downloadUrl?: string;
  raw?: unknown;
  error?: string;
}
