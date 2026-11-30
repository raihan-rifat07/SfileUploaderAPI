import Link from "next/link";
import { ArrowUpRight, Download, FileArchive, FileImage, FileText, Package, Settings2 } from "lucide-react";
import type { FileItem } from "@/src/types";
import { initials } from "@/src/lib/format";

function Icon({ category }: { category?: string }) {
  if (category === "image") return <FileImage size={20}/>;
  if (category === "document") return <FileText size={20}/>;
  if (category === "apk") return <Package size={20}/>;
  if (category === "config") return <Settings2 size={20}/>;
  return <FileArchive size={20}/>;
}

export function FileCard({ file, compact = false }: { file: FileItem; compact?: boolean }) {
  return (
    <Link href={`/file/${encodeURIComponent(file.short)}`} className={`file-card${compact ? " compact" : ""}`}>
      <div className="file-icon"><Icon category={file.category}/></div>
      <div className="file-main">
        <div className="file-name-row"><h3>{file.name}</h3><ArrowUpRight className="card-arrow" size={16}/></div>
        <div className="file-meta"><span>{file.size}</span>{file.date && file.date !== "—" && <><span>•</span><span>{file.date}</span></>}{file.category && <><span>•</span><span className="category-tag">{file.category}</span></>}</div>
      </div>
      <div className="file-stats">
        <span className="avatar-mini">{initials(file.uploader || "SFileX")}</span>
        {typeof file.downloads === "number" && <span className="download-count"><Download size={13}/>{file.downloads.toLocaleString()}</span>}
      </div>
    </Link>
  );
}
