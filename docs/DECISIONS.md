# Decisions

Newest at the bottom. Two or three lines each.

**D1. Separate folder and repository.** The build session started inside an unrelated
project, so First Hour lives in its own folder and its own GitHub repository,
`first-hour`. No other repository was touched.

**D2. Public repository.** GitHub Pages on a free account serves only from public
repositories, and the brief requires Pages. Nothing private goes in the repo.

**D3. Hash routing.** Pages has no server-side fallback, so URLs look like `/#/recover`.
They survive a refresh with no 404 workaround. In-page anchors must move focus with
script, because the hash belongs to the router.

**D4. TypeScript 6, not 7.** `typescript-eslint` supports TypeScript below 6.1 today.
Linting matters more here than the newest compiler.

**D5. One config file.** `src/config.ts` holds the product name, contact address and
demo wording. The HTML title is filled from it at build time.

**D6. The deployed base path comes from the repository name** through the Pages workflow
(`BASE_PATH`). Local builds use `/`.
