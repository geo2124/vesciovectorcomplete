export const RBA_DEMO_EXPIRES_AT = new Date("2026-12-13T00:00:00Z");

export const MAIN_ADMIN_ALLOWLIST = ["geogo3@gmail.com"];

export function isRbaDemoHost(hostname?: string): boolean {
  const targetHost =
    hostname ?? (typeof window !== "undefined" && window.location ? window.location.hostname : "");
  return targetHost.trim().toLowerCase() === "rbademo.vesciovector.ai.studio";
}

export function isRbaDemoExpired(nowMs: number = Date.now()): boolean {
  return nowMs >= RBA_DEMO_EXPIRES_AT.getTime();
}

export function isAllowedMainAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return MAIN_ADMIN_ALLOWLIST.includes(email.trim().toLowerCase());
}
