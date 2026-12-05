// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// GITHUB_PAGES=1 builds a fully static single-page app with relative paths (see .github/workflows).
const githubPages = process.env["GITHUB_PAGES"] === "1";

export default defineConfig({
  // Static hosting needs a local render server only to generate _shell.html.
  // Pin its preset/layout: Netlify auto-detection otherwise writes main.mjs
  // into .netlify/functions-internal, which the prerender preview cannot import.
  ...(githubPages
    ? {
        nitro: {
          preset: "node-server",
          output: {
            dir: "dist",
            publicDir: "dist/client",
            serverDir: "dist/server",
          },
        },
      }
    : {}),
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
    ...(githubPages ? { spa: { enabled: true } } : {}),
  },
  ...(githubPages ? { vite: { base: "./" } } : {}),
});
