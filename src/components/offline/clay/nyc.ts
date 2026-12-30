// Is it dark in New York right now? Sunrise and sunset are worked out locally (no network), for NYC's lat/long.

const LAT = 40.7128;
const LON = -74.006;
const rad = Math.PI / 180;

function sunTimes(dayStartUtc: number): { rise: number; set: number } {
  const d = new Date(dayStartUtc);
  const n = Math.round((dayStartUtc - Date.UTC(d.getUTCFullYear(), 0, 0)) / 86400000);
  const B = (360 / 364) * (n - 81) * rad;
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B); // minutes
  const decl = 23.44 * Math.sin(((360 / 365) * (284 + n)) * rad) * rad;
  const cosH = (Math.sin(-0.833 * rad) - Math.sin(LAT * rad) * Math.sin(decl)) / (Math.cos(LAT * rad) * Math.cos(decl));
  const H = Math.acos(Math.min(1, Math.max(-1, cosH))) / rad / 15; // hours
  const noon = 12 - LON / 15 - eot / 60; // solar noon, hours UTC
  return { rise: dayStartUtc + (noon - H) * 3600000, set: dayStartUtc + (noon + H) * 3600000 };
}

export function isNightInNYC(now = Date.now()): boolean {
  try {
    // today's date in New York, as a UTC midnight
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date(now));
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    const day0 = Date.UTC(get("year"), get("month") - 1, get("day"));
    for (const off of [-1, 0, 1]) {
      const { rise, set } = sunTimes(day0 + off * 86400000);
      if (now >= rise && now < set) return false;
    }
    return true;
  } catch {
    return false;
  }
}
