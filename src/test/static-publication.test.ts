import { describe, expect, it, vi } from "vitest";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { execFileSync } from "node:child_process";

vi.mock("@lovable.dev/vite-tanstack-config", () => ({
  defineConfig: (options: unknown) => options,
}));

describe("static hosting publication", () => {
  it("resolves the real static config without Nitro or its incompatible preview shim", () => {
    const output = execFileSync("bun", ["-e", `
      import config from "./vite.config.ts";
      const resolved = await config({ command: "build", mode: "production" });
      const plugins = (resolved.plugins ?? []).flat(Infinity).filter(Boolean).map(p => p.name);
      console.log(JSON.stringify({ base: resolved.base, plugins }));
    `], {
      cwd: resolve("."),
      env: { ...process.env, GITHUB_PAGES: "1", NETLIFY: "true", NITRO_PRESET: "netlify" },
      encoding: "utf8",
      timeout: 30000,
    });
    const resolved = JSON.parse(output.trim().split("\n").at(-1) ?? "null") as { base: string; plugins: string[] };
    expect(resolved.base).toBe("./");
    expect(resolved.plugins).toContain("tanstack-start-core:config");
    expect(resolved.plugins.filter((name) => name.includes("nitro") || name.includes("prerender-preview"))).toEqual([]);
  });

  it("disables deploy adapters for static hosting even on Netlify, preserving the default Lovable build", async () => {
    vi.stubEnv("GITHUB_PAGES", "1");
    vi.stubEnv("NETLIFY", "true");
    vi.stubEnv("NITRO_PRESET", "netlify");
    try {
      vi.resetModules();
      const staticBuild = (await import("../../vite.config")).default;
      expect(staticBuild).toMatchObject({
        nitro: false,
        tanstackStart: { spa: { enabled: true } },
        vite: { base: "./" },
      });
      vi.stubEnv("GITHUB_PAGES", "0");
      vi.resetModules();
      const lovableBuild = (await import("../../vite.config")).default;
      expect(lovableBuild).not.toHaveProperty("nitro");
      expect(lovableBuild).not.toHaveProperty("tanstackStart.spa");
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });

  it("configures Netlify to publish the static browser entry, not server output", () => {
    const config = readFileSync(resolve("netlify.toml"), "utf8");
    expect(config).toMatch(/command\s*=\s*"bun run build:github"/);
    expect(config).toMatch(/publish\s*=\s*"dist\/client"/);
    const pkg = JSON.parse(readFileSync(resolve("package.json"), "utf8"));
    expect(pkg.scripts["build:github"]).toBe("GITHUB_PAGES=1 vite build && node scripts/github-pages-postbuild.mjs");
  });

  it("creates an index and 404 document whose assets work at root and in a subdirectory", () => {
    const directory = mkdtempSync(join(tmpdir(), "revision-sp-static-"));
    const client = join(directory, "dist/client");
    mkdirSync(client, { recursive: true });
    const shell = '<html><head><link href="/./assets/app.css" rel="stylesheet"></head><body><script type="module" src="/./assets/app.js"></script></body></html>';
    writeFileSync(join(client, "_shell.html"), shell);
    try {
      execFileSync(process.execPath, [resolve("scripts/github-pages-postbuild.mjs")], { cwd: directory });
      const html = readFileSync(join(client, "index.html"), "utf8");
      expect(readFileSync(join(client, "404.html"), "utf8")).toBe(html);
      expect(html).toContain('src="./assets/app.js"');
      expect(html).toContain('href="./assets/app.css"');
      expect(new URL("./assets/app.js", "https://example.netlify.app/#/jeux").pathname).toBe("/assets/app.js");
      expect(new URL("./assets/app.js", "https://example.github.io/revision/#/jeux").pathname).toBe("/revision/assets/app.js");
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});