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
  // Static hosting uses TanStack's native fetch entry to generate _shell.html.
  // No deploy adapter: node-server starts a listener but exports no fetch,
  // breaking the prerender preview shim and keeping the build alive.
  ...(githubPages ? { nitro: false } : {}),
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
    ...(githubPages ? { spa: { enabled: true } } : {}),
  },
  ...(githubPages ? { vite: { base: "./" } } : {}),
});
