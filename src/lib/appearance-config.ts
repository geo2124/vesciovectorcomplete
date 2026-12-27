/**
 * Pure appearance types, defaults, and DOM token helpers.
 * Kept free of store/React imports so data-store.tsx and demo-dataset.ts
 * never create circular ESM dependencies.
 */

export type Skin = {
  accent: string;
  background: string;
  surface: string;
  text: string;
};

export type Appearance = {
  dark: Skin;
  light: Skin;
  /** corner radius in px */
  radius: number;
  /** base font size in px (interface density) */
  fontSize: number;
  /** show the diagonal court texture behind headers */
  texture: boolean;
};

export const defaultAppearance: Appearance = {
  dark: { accent: "#2ec8bb", background: "#0e1b21", surface: "#16262d", text: "#e7f0f2" },
  light: { accent: "#127d75", background: "#f3f7f7", surface: "#ffffff", text: "#16262c" },
  radius: 8,
  fontSize: 16,
  texture: true,
};

export function normalizeAppearance(raw?: Partial<Appearance> | null): Appearance {
  const darkFallback = defaultAppearance.dark;
  const lightFallback = defaultAppearance.light;

  const rawDark = raw?.dark;
  const rawLight = raw?.light;

  return {
    dark: {
      accent:
        (rawDark && typeof rawDark.accent === "string" && rawDark.accent.trim()) ||
        darkFallback.accent,
      background:
        (rawDark && typeof rawDark.background === "string" && rawDark.background.trim()) ||
        darkFallback.background,
      surface:
        (rawDark && typeof rawDark.surface === "string" && rawDark.surface.trim()) ||
        darkFallback.surface,
      text:
        (rawDark && typeof rawDark.text === "string" && rawDark.text.trim()) || darkFallback.text,
    },
    light: {
      accent:
        (rawLight && typeof rawLight.accent === "string" && rawLight.accent.trim()) ||
        lightFallback.accent,
      background:
        (rawLight && typeof rawLight.background === "string" && rawLight.background.trim()) ||
        lightFallback.background,
      surface:
        (rawLight && typeof rawLight.surface === "string" && rawLight.surface.trim()) ||
        lightFallback.surface,
      text:
        (rawLight && typeof rawLight.text === "string" && rawLight.text.trim()) ||
        lightFallback.text,
    },
    radius:
      typeof raw?.radius === "number" && !Number.isNaN(raw.radius)
        ? raw.radius
        : defaultAppearance.radius,
    fontSize:
      typeof raw?.fontSize === "number" && !Number.isNaN(raw.fontSize)
        ? raw.fontSize
        : defaultAppearance.fontSize,
    texture: typeof raw?.texture === "boolean" ? raw.texture : defaultAppearance.texture,
  };
}

function toRgb(hex?: string): [number, number, number] {
  if (!hex || typeof hex !== "string") return [0, 0, 0];
  const h = hex.replace("#", "");
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h;
  const n = Number.parseInt(full.padEnd(6, "0").slice(0, 6), 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex(rgb: [number, number, number]) {
  return `#${rgb
    .map((v) =>
      Math.max(0, Math.min(255, Math.round(Number.isNaN(v) ? 0 : v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/** amount = 0 keeps a, 1 returns b */
export function mix(a: string, b: string, amount: number) {
  const [r1, g1, b1] = toRgb(a);
  const [r2, g2, b2] = toRgb(b);
  return toHex([r1 + (r2 - r1) * amount, g1 + (g2 - g1) * amount, b1 + (b2 - b1) * amount]);
}

function readable(color: string) {
  const [r, g, b] = toRgb(color);
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luma > 0.6 ? "#0b1418" : "#ffffff";
}

/** Turns a skin into the full token set the design system consumes. */
export function skinVars(
  skin?: Partial<Skin> | null,
  fallbackSkin: Skin = defaultAppearance.dark,
): Record<string, string> {
  const accent =
    (skin && typeof skin.accent === "string" && skin.accent.trim()) || fallbackSkin.accent;
  const background =
    (skin && typeof skin.background === "string" && skin.background.trim()) ||
    fallbackSkin.background;
  const surface =
    (skin && typeof skin.surface === "string" && skin.surface.trim()) || fallbackSkin.surface;
  const text = (skin && typeof skin.text === "string" && skin.text.trim()) || fallbackSkin.text;

  return {
    "--ink-950": background,
    "--ink-900": surface,
    "--ink-850": mix(surface, text, 0.06),
    "--ink-800": mix(surface, text, 0.14),
    "--ink-700": mix(surface, text, 0.24),
    "--ink-400": mix(text, surface, 0.45),
    "--ink-300": mix(text, surface, 0.28),
    "--ink-200": mix(text, surface, 0.14),
    "--ink-100": text,
    "--court-600": mix(accent, "#000000", 0.18),
    "--court-500": accent,
    "--court-400": mix(accent, "#ffffff", 0.18),
    "--primary-foreground": readable(accent),
  };
}

const APPEARANCE_PROP_KEYS = [
  "--ink-950",
  "--ink-900",
  "--ink-850",
  "--ink-800",
  "--ink-700",
  "--ink-400",
  "--ink-300",
  "--ink-200",
  "--ink-100",
  "--court-600",
  "--court-500",
  "--court-400",
  "--primary-foreground",
  "--radius",
] as const;

export function clearAppearance() {
  if (typeof document === "undefined") return;
  const targets = document.querySelectorAll<HTMLElement>(".vv-app");
  targets.forEach((el) => {
    APPEARANCE_PROP_KEYS.forEach((k) => el.style.removeProperty(k));
    el.style.removeProperty("font-size");
    delete el.dataset["texture"];
  });
}

export function applyAppearance(
  rawAppearance?: Partial<Appearance> | null,
  theme: "dark" | "light" = "dark",
) {
  if (typeof document === "undefined") return;
  const appearance = normalizeAppearance(rawAppearance);
  const targets = document.querySelectorAll<HTMLElement>(".vv-app");
  if (targets.length === 0) return;
  const activeSkin = theme === "light" ? appearance.light : appearance.dark;
  const fallback = theme === "light" ? defaultAppearance.light : defaultAppearance.dark;
  const vars = skinVars(activeSkin, fallback);
  targets.forEach((el) => {
    Object.entries(vars).forEach(([k, v]) => el.style.setProperty(k, v));
    el.style.setProperty("--radius", `${appearance.radius}px`);
    el.style.fontSize = `${appearance.fontSize}px`;
    el.dataset["texture"] = appearance.texture ? "on" : "off";
  });
}
