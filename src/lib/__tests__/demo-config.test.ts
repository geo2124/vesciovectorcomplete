import { describe, expect, it } from "vitest";
import {
  MAIN_ADMIN_ALLOWLIST,
  RBA_DEMO_EXPIRES_AT,
  isAllowedMainAdminEmail,
  isRbaDemoExpired,
  isRbaDemoHost,
} from "../demo-config";

describe("demo-config hostname detection, 12/12/2026 expiration cutoff & admin allowlist", () => {
  it("exports RBA_DEMO_EXPIRES_AT at 2026-12-13T00:00:00Z (valid through end of 12/12/2026)", () => {
    expect(RBA_DEMO_EXPIRES_AT.toISOString()).toBe("2026-12-13T00:00:00.000Z");
    expect(isRbaDemoExpired(new Date("2026-12-12T23:59:59Z").getTime())).toBe(false);
    expect(isRbaDemoExpired(new Date("2026-12-13T00:00:00Z").getTime())).toBe(true);
    expect(isRbaDemoExpired(new Date("2026-12-14T12:00:00Z").getTime())).toBe(true);
  });

  it("detects RBA demo Firebase Hosting and AI Studio hostnames case-insensitively while excluding Admin portal hosts", () => {
    expect(isRbaDemoHost("rba-vesciovector.web.app")).toBe(true);
    expect(isRbaDemoHost("RBA-VescioVector.web.app")).toBe(true);
    expect(isRbaDemoHost("rba-vesciovector.firebaseapp.com")).toBe(true);
    expect(isRbaDemoHost("rbademo.vesciovector.ai.studio")).toBe(true);
    expect(isRbaDemoHost("RBADemo.VescioVector.ai.studio")).toBe(true);
    expect(isRbaDemoHost("vesciovector.web.app")).toBe(false);
    expect(isRbaDemoHost("vesciovector.firebaseapp.com")).toBe(false);
    expect(isRbaDemoHost("vesciovector.ai.studio")).toBe(false);
    expect(isRbaDemoHost("localhost")).toBe(false);
  });

  it("restricts MAIN_ADMIN_ALLOWLIST strictly to geogo3@gmail.com", () => {
    expect(MAIN_ADMIN_ALLOWLIST).toEqual(["geogo3@gmail.com"]);
    expect(isAllowedMainAdminEmail("geogo3@gmail.com")).toBe(true);
    expect(isAllowedMainAdminEmail("GEOGO3@GMAIL.COM")).toBe(true);
    expect(isAllowedMainAdminEmail("intruder@example.com")).toBe(false);
    expect(isAllowedMainAdminEmail(null)).toBe(false);
  });
});
