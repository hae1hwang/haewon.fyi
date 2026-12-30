import type { NextConfig } from "next";
import { SITE_OFFLINE } from "./src/data/offline";

const nextConfig: NextConfig = {
  // static HTML/CSS/JS in `out/`, which is what GitHub Pages serves
  output: "export",
  devIndicators: false,
  // the closed-site switch (src/data/offline.ts) as a build-time constant, so a closed build
  // leaves the desktop's code out of the home page altogether instead of just not showing it
  env: { SITE_OFFLINE: SITE_OFFLINE ? "1" : "" },
};

export default nextConfig;
