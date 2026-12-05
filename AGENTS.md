<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Static browser app except the user-authorized Lovable Cloud global leaderboard; no AI or other external API calls. Keep GitHub Pages and Netlify-compatible browser access, with local-only scores as the offline fallback.
- Routing uses hash history (`#/…`) and the app renders client-only behind `<ClientOnly>` in __root, so the server never renders route HTML (the hash is invisible to the server, and SSR HTML would mismatch).
- `bun run build:github` (GITHUB_PAGES=1) builds a SPA with `base: "./"` and post-processes `dist/client` via scripts/github-pages-postbuild.mjs; the workflow is .github/workflows/pages.yml. Keep the default build working for Lovable publishing too.
- Netlify must use the existing static build and publish `dist/client` through root `netlify.toml`; the static-only Vite branch pins Nitro to `node-server` with explicit `dist/client` and `dist/server` outputs so platform auto-detection cannot break shell prerendering; the render server is build-time only, never deployed.
- All content lives in /public/data (JSON) and /public/documents (Markdown fiches + PDFs), fetched at runtime with URLs built by `assetUrl()` from `import.meta.env.BASE_URL`: the user edits it on GitHub without touching code.
- Content files are validated with zod schemas in src/lib (library: content.ts, quiz: quiz-schema.ts) and errors name the file and field.
- localStorage goes only through src/lib/storage.ts (versioned prefix, try/catch, in-memory fallback).
- Never invent operational values; placeholder content is flagged `exemple: true` and shows « EXEMPLE – À REMPLACER ».
- PDFs are hosted in the Cloudflare R2 bucket `pdf-firefight` (too large for GitHub's 100 MB limit); library.json `pdfBaseUrl` points at its public r2.dev URL and each document's `pdf` is the object key.
- Games: rules in plain TS under src/lib/<game>/ (no React/canvas), rendering and UI in src/components/games/; content in public/data/games/*.json validated by zod (testable, editable without code).
- Leaderboards are shared top-10 per game through public.read/validated-insert Lovable Cloud access in src/lib/shared-scores.ts; src/lib/scores.ts remains the offline device-local fallback. Never expose update/delete rights or privileged keys to the browser.
- Quick games (vrai-faux, bilan-suap, plaques-danger, etablissement-express, raccord-mystere, triage) share src/lib/games/ (content.ts schemas, scoring.ts rules, registry.ts list) and two engines in src/components/games/shared/ (RapidGame = countdown + streak bonus, OrderGame = build a sequence by tap/drag); one route /jeux/$jeu (less duplication; progression keeps its own route).
- Bilan actions use context-specific categories validated against the content JSON, through the shared rapid engine with optional drag-and-drop; this allows many sourced rounds without pretending surveillance and transmission are strictly sequential.
- The progression teammate has a separate simulation position updated on every successful move, including carrying; the fixed outbound guide trail must not determine teammate movement.
- Material photographs use asset pointers and absolute asset-serving URLs in editable game JSON so external static hosting resolves the same verified PDF crops.
- The triage game uses only categories and branches attested in the supplied document, including a secondary-triage outcome; do not infer an undocumented UA/UR mapping.
