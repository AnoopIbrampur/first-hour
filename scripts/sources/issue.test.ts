import { describe, expect, it } from 'vitest';
import { BOT, decide, fingerprintOf, ISSUE_TITLE, syncIssue, type IssueRow } from './issue.mjs';

const body = (fp: string) => `Report\n<!-- sources-fingerprint: ${fp} -->\n`;
const issue = (over: Partial<IssueRow> = {}): IssueRow => ({
  number: 7,
  title: ISSUE_TITLE,
  body: body('aaaa'),
  login: BOT,
  pull: false,
  ...over,
});

describe('issue decisions', () => {
  it('findings and no open issue: create', () => {
    expect(decide({ issues: [], hasFindings: true, fingerprint: 'aaaa' })).toEqual({ type: 'create' });
  });
  it('findings, open issue, same fingerprint: nothing', () => {
    expect(decide({ issues: [issue()], hasFindings: true, fingerprint: 'aaaa' })).toEqual({ type: 'none' });
  });
  it('findings, open issue, different fingerprint: update', () => {
    expect(decide({ issues: [issue()], hasFindings: true, fingerprint: 'bbbb' })).toEqual({ type: 'update', number: 7 });
  });
  it('no findings and an open issue: close', () => {
    expect(decide({ issues: [issue()], hasFindings: false, fingerprint: 'x' })).toEqual({ type: 'close', number: 7 });
  });
  it('no findings and no issue: nothing', () => {
    expect(decide({ issues: [], hasFindings: false, fingerprint: 'x' })).toEqual({ type: 'none' });
  });
  it('ignores an issue with our title by someone else, and pull requests', () => {
    const fake = [issue({ login: 'someone' }), issue({ number: 8, pull: true })];
    expect(decide({ issues: fake, hasFindings: true, fingerprint: 'aaaa' })).toEqual({ type: 'create' });
    expect(decide({ issues: fake, hasFindings: false, fingerprint: 'x' })).toEqual({ type: 'none' });
  });
  it('reads the last fingerprint in a body', () => {
    expect(fingerprintOf(`${body('1111')}${body('2222')}`)).toBe('2222');
    expect(fingerprintOf(null)).toBeNull();
  });
});

describe('syncIssue', () => {
  const run = (issues: IssueRow[], hasFindings: boolean, fingerprint: string) => {
    const calls: string[][] = [];
    const gh = (args: string[]) => {
      calls.push(args);
      return args[0] === 'api' ? issues.map((i) => JSON.stringify(i)).join('\n') : '';
    };
    const action = syncIssue({ gh, repo: 'o/r', bodyFile: 'report.md', hasFindings, fingerprint });
    return { action, calls: calls.slice(1) };
  };
  it('creates with a body file, not an interpolated body', () => {
    const { calls } = run([], true, 'aaaa');
    expect(calls).toEqual([['issue', 'create', '--title', ISSUE_TITLE, '--body-file', 'report.md']]);
  });
  it('updates and comments, because editing alone notifies nobody', () => {
    const { calls } = run([issue()], true, 'bbbb');
    expect(calls.map((c) => c[1])).toEqual(['edit', 'comment']);
    expect(calls[0]).toContain('--body-file');
  });
  it('comments and closes', () => {
    const { calls } = run([issue()], false, 'x');
    expect(calls[0]).toEqual(['issue', 'comment', '7', '--body', 'The latest check found nothing to fix.']);
    expect(calls[1]).toEqual(['issue', 'close', '7']);
  });
  it('does nothing when the fingerprint is the same', () => {
    expect(run([issue()], true, 'aaaa').calls).toEqual([]);
  });
});
