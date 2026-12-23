import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { config } from './config';

describe('production build', () => {
  it('puts asset URLs under BASE_PATH and fills the title from config', () => {
    const outDir = mkdtempSync(join(tmpdir(), 'fh-build-'));
    try {
      execFileSync('npx', ['vite', 'build', '--outDir', outDir, '--emptyOutDir'], {
        env: { ...process.env, BASE_PATH: '/first-hour/' },
        stdio: 'pipe',
      });
      const html = readFileSync(join(outDir, 'index.html'), 'utf8');
      const urls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1] ?? '');
      const assets = urls.filter((u) => u.includes('assets/'));
      expect(assets.length).toBeGreaterThan(0);
      for (const u of assets) expect(u.startsWith('/first-hour/assets/')).toBe(true);
      expect(html).toContain(`<title>${config.appName}</title>`);
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  }, 60_000);
});
