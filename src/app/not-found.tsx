import Link from "next/link";
import { ClayOffline } from "@/components/offline/ClayOffline";

// any address that doesn't exist. While the site is closed that shows the offline page too, so
// there's no way to land on anything else (GitHub Pages serves this as 404.html for every unknown path)
export default function NotFound() {
  if (process.env.SITE_OFFLINE) return <ClayOffline />;
  return (
    <main
      className="flex h-full flex-col items-center justify-center gap-2 text-center text-[#3a3a38]"
      style={{ background: "var(--desktop-bg)" }}
    >
      <p className="text-[15px] font-semibold">Page not found</p>
      <Link href="/" className="text-[13px] text-[var(--aqua-accent)] underline">
        Back to the desktop
      </Link>
    </main>
  );
}
