import type { Metadata } from "next";
import { ClayOffline } from "@/components/offline/ClayOffline";

// the second direction for the closed page: a clay diorama of the living room (the pixel version is at /offline)
export const metadata: Metadata = {
  description: "haewon.fyi is offline for a little bit while I make some updates.",
  robots: { index: false },
};

export default function OfflineClayPage() {
  return <ClayOffline />;
}
