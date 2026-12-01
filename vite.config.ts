// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const isFirebaseSpa = process.env.FIREBASE_SPA === "1";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
    ...(isFirebaseSpa
      ? {
          spa: {
            enabled: true,
            prerender: {
              outputPath: "/index.html",
              crawlLinks: false,
            },
          },
        }
      : {}),
  },
  nitro: isFirebaseSpa
    ? false
    : {
        preset: "node-server",
      },
  vite: {
    resolve: {
      dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
    },
    optimizeDeps: {
      entries: ["src/**/*.{ts,tsx}"],
      include: [
        "react",
        "react-dom",
        "react-dom/client",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/react-virtual",
        "@hookform/resolvers/zod",
        "react-hook-form",
        "zod",
        "@radix-ui/react-popover",
        "clsx",
        "tailwind-merge",
        "lucide-react",
        "sonner",
        "recharts",
        "qrcode.react",
        "html5-qrcode",
        "jspdf",
        "jspdf-autotable",
        "html2canvas",
        "firebase/app",
        "firebase/auth",
        "firebase/firestore",
        "firebase/functions",
        "firebase/storage",
      ],
    },
    server: {
      hmr: false,
    },
  },
});
