import type { Metadata } from "next";
import { Offline } from "@/components/offline/Offline";

// always shows the offline page, so it can be tried out on localhost while the real desktop is live
export const metadata: Metadata = {
  description: "haewon.fyi is offline for a little bit while I make some updates.",
  robots: { index: false },
};

export default function OfflinePage() {
  return <Offline />;
}
