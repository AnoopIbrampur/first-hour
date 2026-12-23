// Usage: npm run sources [-- --out report.md]   |   npm run sources:accept
// Visits the official pages our content copies from and tells a person what changed.
// Exit 0: nothing to do. 1: something needs a person. 2: the check itself broke.
// It never edits content. `--accept` rewrites data/source-pages.json after a person has reread the pages.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';
import { createServer } from 'vite';

const USER_AGENT = 'source-page-check/1.0';
const TIMEOUT_MS = 20_000;
const PAUSE_MS = 1000;
const RETRIES = 2;

const root = fileURLToPath(new URL('..', import.meta.url));
const baselinePath = `${root}data/source-pages.json`;
const args = process.argv.slice(2);
const accept = args.includes('--accept');
const outIndex = args.indexOf('--out');
const outFile = outIndex >= 0 ? args[outIndex + 1] : undefined;
if (outIndex >= 0 && !outFile) {
  console.error('--out needs a file name');
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function visit(url) {
  let last;
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    if (attempt > 0) await sleep(PAUSE_MS * 2 * attempt);
    try {
      const res = await fetch(url, {
        headers: { 'user-agent': USER_AGENT, accept: 'text/html,application/xhtml+xml' },
        redirect: 'follow',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const retry = res.status === 429 || res.status >= 500;
      const html = retry ? '' : await res.text();
      last = { url, status: res.status, finalUrl: res.url, contentType: res.headers.get('content-type') ?? '', html };
      if (!retry) return last;
    } catch (err) {
      const code = err?.cause?.code ?? err?.code ?? err?.name ?? 'fetch failed';
      last = { url, error: String(code).replace(/[^A-Za-z0-9_ -]/g, '').slice(0, 40) || 'fetch failed' };
    }
  }
  return last;
}

/** One page at a time per host, with a pause; different hosts run side by side. */
async function visitAll(urls, hostOf) {
  const byHost = new Map();
  for (const url of urls) byHost.set(hostOf(url), [...(byHost.get(hostOf(url)) ?? []), url]);
  const results = [];
  await Promise.all(
    [...byHost.values()].map(async (group) => {
      for (const [i, url] of group.entries()) {
        if (i > 0) await sleep(PAUSE_MS);
        results.push(await visit(url));
      }
    }),
  );
  return results;
}

const server = await createServer({
  root,
  configFile: false,
  logLevel: 'silent',
  cacheDir: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
  resolve: { alias: { '@': `${root}src` } },
});

try {
  const lib = await server.ssrLoadModule('/scripts/sources/lib.ts');
  const { SOURCES, RECOVERY_STEPS } = await server.ssrLoadModule('/src/content/recovery/index.ts');
  const expected = lib.collectExpected(Object.values(SOURCES), RECOVERY_STEPS);
  const wanted = expected.phones.map((p) => p.key);

  let old = null;
  if (existsSync(baselinePath)) old = lib.parseBaseline(readFileSync(baselinePath, 'utf8'));
  else if (!accept) throw new Error('data/source-pages.json is missing. Run npm run sources:accept first.');

  const fetched = await visitAll(
    expected.pages.map((p) => p.url),
    lib.hostOf,
  );
  const pages = fetched.map((f) => {
    let doc = null;
    if (f.html) {
      const dom = new JSDOM(f.html, { virtualConsole: new VirtualConsole() });
      doc = dom.window.document;
    }
    const { html: _html, ...rest } = f;
    void _html;
    return lib.evaluateFetch(rest, doc, wanted);
  });
  if (!pages.some((p) => p.readable)) throw new Error('No page could be read at all. Is this machine offline?');

  if (accept) {
    const result = lib.acceptBaseline(expected, pages, old);
    if (!result.ok) {
      console.error('Not accepted. These phone numbers are on none of the pages, so nothing was written:');
      for (const p of result.missing) console.error(`  ${p.label}, ${p.display}`);
      process.exit(1);
    }
    writeFileSync(baselinePath, lib.serializeBaseline(result.baseline));
    console.log(`Wrote data/source-pages.json (${Object.keys(result.baseline.pages).length} pages).`);
    for (const url of result.kept) {
      const page = pages.find((p) => p.url === url);
      console.log(`Could not be read, old entry kept: ${url} (${page?.reason ?? 'unknown'})`);
    }
    process.exit(0);
  }

  const today = new Date().toISOString().slice(0, 10);
  const r = lib.review({ expected, pages, baseline: old, today });
  const report = lib.renderReport(r, today);
  console.log(report);
  if (outFile) writeFileSync(outFile, report);
  process.exitCode = r.fixNow.length + r.lookAt.length > 0 ? 1 : 0;
} catch (err) {
  console.error(`The check itself broke: ${err instanceof Error ? err.message : err}`);
  process.exitCode = 2;
} finally {
  await server.close();
}
