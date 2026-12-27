export function isDemoMode(): boolean {
  return import.meta.env.VITE_APP_MODE === "demo";
}
