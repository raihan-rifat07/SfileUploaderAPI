"use client";

import { useRouter } from "next/navigation";
import type { CSSProperties } from "react";
import { GooeySearchTabs } from "gooey-search-tabs";
import "gooey-search-tabs/styles.css";
import { sileo } from "sileo";

// Real listing navigation: Latest / Trending are routes, Search is the
// /search?q=... page, anything else is a /category/<slug> route.
export const LISTING_TABS = [
  { label: "Latest", value: "latest" },
  { label: "Trending", value: "trending" },
  { label: "Search", value: "search" },
];

export const CATEGORY_TABS = [
  { label: "APK", value: "apk" },
  { label: "Config", value: "config" },
  { label: "Document", value: "document" },
  { label: "Image", value: "image" },
  { label: "Other", value: "other" },
];

// --gst-* vars matched to the app theme (globals.css: --bg #f7f9fc,
// --ink #10131a, --blue #2f66ff, --muted #667085).
const GST_STYLE = {
  "--gst-bg": "#ffffff",
  "--gst-bridge-bg": "#ffffff",
  "--gst-text": "#667085",
  "--gst-tab-active-text": "#1749d2",
  "--gst-tab-indicator-bg": "rgba(47,102,255,.12)",
  "--gst-input-text": "#10131a",
  "--gst-placeholder": "#98a2b3",
  "--gst-hover": "#f1f4f8",
  "--gst-focus-ring": "rgba(47,102,255,.24)",
  "--gst-shadow": "0 8px 30px rgba(16,19,26,.07)",
} as CSSProperties;

export function DiscoveryTabs({
  tabs = LISTING_TABS,
  activeTab,
  value,
  defaultValue,
  onValueChange,
  onTabChange,
  placeholder = "Search files, archives, apps…",
}: {
  tabs?: { label: string; value: string }[];
  activeTab: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onTabChange?: (value: string) => void;
  placeholder?: string;
}) {
  const router = useRouter();

  function handleTabChange(next: string) {
    if (onTabChange) { onTabChange(next); return; }
    if (next === "latest") router.push("/latest");
    else if (next === "trending") router.push("/trending");
    else if (next === "search") router.push("/search");
    else router.push(`/category/${next}`);
  }

  function handleSearch(query: string) {
    const q = query.trim();
    if (!q) {
      sileo.warning({ title: "Type a keyword first", description: "Enter a filename, archive or app name to search." });
      return;
    }
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <GooeySearchTabs
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      value={value}
      defaultValue={defaultValue}
      onChange={onValueChange}
      onSearch={handleSearch}
      placeholder={placeholder}
      preset="smooth"
      gooey
      gooeyIntensity={0.6}
      theme="light"
      searchPosition="left"
      className="discovery-tabs"
      style={GST_STYLE}
    />
  );
}
