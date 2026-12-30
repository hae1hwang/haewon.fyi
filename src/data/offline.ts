// Closing the live site for a while: set CLOSED to true and push, and haewon.fyi shows a short
// "offline for a bit" page with a little pet instead of the desktop. Set it back to false to reopen.
// Only the built site is affected: `npm run dev` on localhost always shows the real desktop, so
// you can keep working on it. The closed page itself can be previewed at localhost:3001/offline.
// (next.config.ts reads this and hands it to src/app/page.tsx as process.env.SITE_OFFLINE.)
const CLOSED = true;

export const SITE_OFFLINE = CLOSED && process.env.NODE_ENV === "production";
