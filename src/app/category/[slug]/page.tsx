import { SiteShell } from "@/src/components/site-shell";
import { FileList } from "@/src/components/file-list";
import { CATEGORY_TABS } from "@/src/components/discovery-tabs";
export default async function CategoryPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;return <SiteShell><FileList endpoint={`/api/category/${encodeURIComponent(slug)}`} title={`${slug.charAt(0).toUpperCase()+slug.slice(1)} files`} eyebrow="Category" tabs={CATEGORY_TABS} activeTab={slug}/></SiteShell>}
