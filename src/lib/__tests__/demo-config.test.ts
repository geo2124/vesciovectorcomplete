import { describe, expect, it, vi, afterEach } from "vitest";
import { isDemoMode } from "../demo-config";

describe("demo-config SaaS mode detection", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns false by default in standard multi-tenant SaaS mode", () => {
    vi.stubEnv("VITE_APP_MODE", "");
    expect(isDemoMode()).toBe(false);
  });

  it("returns true only when VITE_APP_MODE is explicitly set to demo", () => {
    vi.stubEnv("VITE_APP_MODE", "demo");
    expect(isDemoMode()).toBe(true);

    vi.stubEnv("VITE_APP_MODE", "production");
    expect(isDemoMode()).toBe(false);
  });
});
