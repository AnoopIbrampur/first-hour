export const ISSUE_TITLE: string;
export const BOT: string;
export interface IssueRow {
  number: number;
  title: string;
  body: string | null;
  login: string;
  pull: boolean;
}
export type IssueAction =
  | { type: 'none' }
  | { type: 'create' }
  | { type: 'update'; number: number }
  | { type: 'close'; number: number };
export function fingerprintOf(body: string | null | undefined): string | null;
export function ourIssue(issues: IssueRow[]): IssueRow | null;
export function decide(input: { issues: IssueRow[]; hasFindings: boolean; fingerprint: string | null }): IssueAction;
export function syncIssue(input: {
  gh: (args: string[]) => string;
  repo: string;
  bodyFile: string;
  hasFindings: boolean;
  fingerprint: string | null;
}): IssueAction;
