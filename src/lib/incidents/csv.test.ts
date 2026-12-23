import { describe, expect, it } from 'vitest';
import { csvCell, csvFileName, toCsv } from './csv';
import type { Incident } from './types';

function inc(over: Partial<Incident> = {}): Incident {
  return {
    id: 'a',
    createdAt: '2026-12-01T00:00:00.000Z',
    date: '2026-12-05',
    type: 'bank',
    channel: 'phone',
    status: 'open',
    stepIds: ['a', 'b', 'c'],
    doneStepIds: ['a', 'b'],
    isSample: false,
    ...over,
  };
}

describe('csvCell', () => {
  const dangerous = [
    '=1+1',
    '+1',
    '-1',
    '@SUM(A1)',
    '\t=1',
    '\r=1',
    '  =1+1',
    '\n=1',
    '\u0001=1',
    '\u00A0=1',
    '\uFF1D1+1',
    '\uFF0B1',
    '\uFF0D1',
    '\uFF20SUM(A1)',
    ' \t @x',
    '=HYPERLINK("http://x","y")',
  ];
  it.each(dangerous)('prefixes %j with an apostrophe', (v) => {
    expect(csvCell(v).startsWith(`"'`)).toBe(true);
  });

  const safe = ['Room 4', '', '1 + 1', 'a=b', 'Tech support', '2026-12-05', 'He said "hi"'];
  it.each(safe)('leaves %j alone', (v) => {
    expect(csvCell(v)).toBe(`"${v.replace(/"/g, '""')}"`);
  });

  it('doubles quotes and keeps commas and line breaks inside quotes', () => {
    expect(csvCell('a "b", c\nd')).toBe('"a ""b"", c\nd"');
  });
});

describe('toCsv', () => {
  it('starts with a byte order mark, uses CRLF, and quotes every cell', () => {
    const text = toCsv([inc({ residentLabel: 'B.T.', notes: 'said "hi", left' })], '2026-12');
    expect(text.charCodeAt(0)).toBe(0xfeff);
    const lines = text.slice(1).split('\r\n');
    expect(lines[0]).toBe('"Date","Type","Channel","Status","Steps done","Resident label","Notes","Sample"');
    expect(lines[1]).toBe('"2026-12-05","Bank or card company","Phone","Open","2 of 3","B.T.","said ""hi"", left",""');
    expect(lines[2]).toBe('');
    expect(text).not.toContain('Includes sample data');
  });

  it('neutralises formulas in notes and labels', () => {
    const text = toCsv([inc({ residentLabel: '=cmd|x', notes: '+1 555' })], '2026-12');
    expect(text).toContain(`"'=cmd|x"`);
    expect(text).toContain(`"'+1 555"`);
  });

  it('marks sample rows when a month has only samples, with no note row', () => {
    const text = toCsv([inc({ isSample: true }), inc({ id: 'b', date: '2026-12-06', isSample: true })], '2026-12');
    const lines = text.slice(1).split('\r\n');
    expect(lines[1]?.endsWith('"Sample"')).toBe(true);
    expect(lines[2]?.endsWith('"Sample"')).toBe(true);
    expect(lines[3]).toBe('');
    expect(text).not.toContain('Includes sample data');
  });

  it('leaves samples out when the month has real reports', () => {
    const text = toCsv([inc({ isSample: true, residentLabel: 'SAMPLE-ROW' }), inc({ id: 'b', date: '2026-12-06' })], '2026-12');
    expect(text).not.toContain('SAMPLE-ROW');
    expect(text.slice(1).trim().split('\r\n')).toHaveLength(2);
  });

  it('masks private numbers again on the way out', () => {
    const text = toCsv([inc({ notes: 'card 4111 1111 1111 1111', residentLabel: 'SSN 123-45-6789' })], '2026-12');
    expect(text).not.toContain('4111');
    expect(text).not.toContain('123-45-6789');
    expect(text).toContain('[card number hidden]');
  });

  it('writes "No steps saved" for a report with no steps', () => {
    expect(toCsv([inc({ stepIds: [], doneStepIds: [] })], '2026-12')).toContain('"No steps saved"');
  });

  it('puts "includes-sample" in the file name only for sample rows', () => {
    expect(csvFileName('2026-12')).toBe('incidents-2026-12.csv');
    expect(csvFileName('2026-12', true)).toBe('incidents-2026-12-includes-sample.csv');
  });

  it('only includes the chosen month, oldest first', () => {
    const text = toCsv(
      [inc({ date: '2026-12-09' }), inc({ date: '2026-11-30' }), inc({ date: '2026-12-01' })],
      '2026-12',
    );
    const rows = text.slice(1).trim().split('\r\n').slice(1);
    expect(rows.map((r) => r.slice(0, 12))).toEqual(['"2026-12-01"', '"2026-12-09"']);
  });
});
