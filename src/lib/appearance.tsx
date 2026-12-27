/**
 * Runtime UI customisation. The academy can restyle the dark skin and the
 * light skin independently; the values are stored with the rest of the data
 * and applied as CSS variables on `.vv-app`, so every screen follows instantly.
 */
import { useEffect } from "react";
import { applyAppearance, clearAppearance } from "@/lib/appearance-config";
import { useDB } from "@/lib/data-store";
import { useTheme } from "@/lib/theme";

export {
  applyAppearance,
  clearAppearance,
  defaultAppearance,
  mix,
  normalizeAppearance,
  skinVars,
  type Appearance,
  type Skin,
} from "@/lib/appearance-config";

/** Mounted strictly inside the tenant workspace DataProvider — keeps `.vv-app` in sync without polluting `:root`. */
export function AppearanceSync() {
  const { db, ready } = useDB();
  const { theme } = useTheme();

  useEffect(() => {
    try {
      applyAppearance(db?.appearance, theme);
    } catch (e) {
      console.warn("Appearance sync error:", e);
    }
    return () => {
      try {
        clearAppearance();
      } catch {
        // ignore cleanup errors
      }
    };
  }, [db?.appearance, theme, ready]);

  return null;
}
