import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const RESERVED_SLUGS = new Set([
  "default",
  "dev-workspace",
  "dev_workspace",
  "vescio-vector",
  "vesciovector",
  "www",
  "app",
  "preview",
]);

export function normalizeTenantSlug(raw?: string | null): string {
  if (!raw || typeof raw !== "string") return "";
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned || RESERVED_SLUGS.has(cleaned) || /^\d+$/.test(cleaned)) {
    return "";
  }
  return cleaned;
}

export function getTenantSlug(): string {
  if (typeof window === "undefined") return "";

  // 1. Explicit verified active tenant persisted after claims/membership resolution
  try {
    const storedTenant =
      window.localStorage.getItem("vv_current_tenant") ||
      window.localStorage.getItem("activeTenantSlug") ||
      window.localStorage.getItem("vv_tenant_id") ||
      window.localStorage.getItem("vv_tenant_slug") ||
      window.localStorage.getItem("vv_active_tenant");
    if (storedTenant && storedTenant.trim()) {
      const normalized = normalizeTenantSlug(storedTenant);
      if (normalized) {
        if (normalized !== storedTenant.trim()) {
          window.localStorage.setItem("vv_current_tenant", normalized);
          window.localStorage.setItem("activeTenantSlug", normalized);
        }
        return normalized;
      }
    }
  } catch {
    // ignore storage access errors
  }

  // 2. Explicit query parameter (?tenant=slug) — useful for platform admin deep links
  try {
    const params = new URLSearchParams(window.location.search);
    const paramTenant = params.get("tenant")?.trim();
    if (paramTenant) {
      const normalized = normalizeTenantSlug(paramTenant);
      if (normalized) {
        return normalized;
      }
    }
  } catch {
    // ignore search param parsing failure
  }

  // 3. Optional dev-only fallback when VITE_DEFAULT_TENANT is explicitly configured
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | boolean | undefined> })
      .env;
    if (
      !env?.PROD &&
      typeof env?.VITE_DEFAULT_TENANT === "string" &&
      env.VITE_DEFAULT_TENANT.trim()
    ) {
      const normalized = normalizeTenantSlug(env.VITE_DEFAULT_TENANT);
      if (normalized) {
        return normalized;
      }
    }
  } catch {
    // ignore env read errors
  }

  return "";
}

export function setTenantSlug(slug: string): void {
  if (typeof window === "undefined") return;
  try {
    const normalized = normalizeTenantSlug(slug);
    if (!normalized) {
      clearTenantSlug();
      return;
    }
    window.localStorage.setItem("vv_current_tenant", normalized);
    window.localStorage.setItem("activeTenantSlug", normalized);
  } catch {
    // ignore storage errors
  }
}

export function clearTenantSlug(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem("vv_current_tenant");
    window.localStorage.removeItem("activeTenantSlug");
    window.localStorage.removeItem("vv_tenant_id");
    window.localStorage.removeItem("vv_tenant_slug");
    window.localStorage.removeItem("vv_active_tenant");
  } catch {
    // ignore storage errors
  }
}
