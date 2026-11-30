"use client";
import { SiteShell } from "@/src/components/site-shell";
import { FileList } from "@/src/components/file-list";
import { useParams } from "next/navigation";
export default function UserFilesPage(){
  const { username } = useParams<{ username: string }>();
  return <SiteShell><FileList endpoint={`/api/user/${encodeURIComponent(username || "")}/files`} title="User files" eyebrow="Creator profile" empty="This user has no public files on this page." /></SiteShell>;
}
