import { SiteShell } from "@/src/components/site-shell";
import { FileList } from "@/src/components/file-list";
export default function TrendingPage(){return <SiteShell><FileList endpoint="/api/trending" title="Trending files" eyebrow="Popular downloads" activeTab="trending"/></SiteShell>}
