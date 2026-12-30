import type { Metadata } from "next";
import { ClayOffline } from "@/components/offline/ClayOffline";

// this runs at build time (the site is a static export built on GitHub's UTC
// servers), so the zone is pinned rather than left to the machine's default
const TIME_ZONE = "America/New_York";

function formatLastUpdated(date: Date) {
  const day = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: TIME_ZONE,
  });
  return `Updated ${day}`;
}

// while the site is closed, search results and link previews say so too
export const metadata: Metadata = process.env.SITE_OFFLINE
  ? { description: "haewon.fyi is offline for a little bit while I make some updates. Back soon!" }
  : {};

export default async function Home() {
  if (process.env.SITE_OFFLINE) return <ClayOffline />;
  // imported only when the site is open, so the closed page doesn't carry the whole desktop
  const { Desktop } = await import("@/components/desktop/Desktop");
  const lastUpdated = formatLastUpdated(new Date());
  return <Desktop lastUpdated={lastUpdated} />;
}
