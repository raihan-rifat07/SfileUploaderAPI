import { SiteShell } from "@/src/components/site-shell";
import { FileList } from "@/src/components/file-list";
export default function LatestPage(){return <SiteShell><FileList endpoint="/api/latest" title="Latest uploads" eyebrow="Public feed" activeTab="latest"/></SiteShell>}
