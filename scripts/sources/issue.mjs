// Keeps one GitHub issue in step with the latest source check. Used by .github/workflows/sources.yml.
// `gh` is passed in so the decision can be tested without GitHub.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const ISSUE_TITLE = 'Source check: a phone number or page needs a look';
export const BOT = 'github-actions[bot]';

export function fingerprintOf(body) {
  const all = [...String(body ?? '').matchAll(/<!-- sources-fingerprint: ([0-9a-f]+) -->/g)];
  return all.at(-1)?.[1] ?? null;
}

/** Anyone can open an issue with our title, so the author counts too. */
export function ourIssue(issues) {
  return issues.find((i) => !i.pull && i.title === ISSUE_TITLE && i.login === BOT) ?? null;
}

export function decide({ issues, hasFindings, fingerprint }) {
  const open = ourIssue(issues);
  if (hasFindings && !open) return { type: 'create' };
  if (hasFindings && open) {
    return fingerprintOf(open.body) === fingerprint ? { type: 'none' } : { type: 'update', number: open.number };
  }
  if (open) return { type: 'close', number: open.number };
  return { type: 'none' };
}

function listOpen(gh, repo) {
  const out = gh([
    'api',
    '--paginate',
    `repos/${repo}/issues?state=open&per_page=100`,
    '--jq',
    '.[] | {number, title, body, login: .user.login, pull: (.pull_request != null)}',
  ]);
  return out
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));
}

export function syncIssue({ gh, repo, bodyFile, hasFindings, fingerprint }) {
  const action = decide({ issues: listOpen(gh, repo), hasFindings, fingerprint });
  if (action.type === 'create') gh(['issue', 'create', '--title', ISSUE_TITLE, '--body-file', bodyFile]);
  if (action.type === 'update') {
    gh(['issue', 'edit', String(action.number), '--body-file', bodyFile]);
    gh(['issue', 'comment', String(action.number), '--body', 'The findings changed. The description has been updated.']);
  }
  if (action.type === 'close') {
    gh(['issue', 'comment', String(action.number), '--body', 'The latest check found nothing to fix.']);
    gh(['issue', 'close', String(action.number)]);
  }
  return action;
}

const runGh = (args) => execFileSync('gh', args, { encoding: 'utf8' });

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [bodyFile] = process.argv.slice(2);
  const exit = process.env.CHECK_EXIT;
  const repo = process.env.GITHUB_REPOSITORY;
  if (!bodyFile || !repo || (exit !== '0' && exit !== '1')) {
    console.error('Usage: CHECK_EXIT=0|1 GITHUB_REPOSITORY=owner/name node issue.mjs report.md');
    process.exit(2);
  }
  const fingerprint = fingerprintOf(readFileSync(bodyFile, 'utf8'));
  const action = syncIssue({ gh: runGh, repo, bodyFile, hasFindings: exit === '1', fingerprint });
  console.log(`Issue action: ${action.type}`);
}
