import { describe, expect, it } from 'vitest';
import { groupHits } from './testUtil';

describe('investment and romance signals', () => {
  it.each([
    ['guaranteed', 'Guaranteed returns with zero risk.'],
    ['percent a week', 'You can earn 20 percent a week.'],
    ['private deal', 'A private opportunity only for people with savings like yours.'],
    ['overseas', 'I am stuck overseas and my account is frozen.'],
    ['widowed doctor', 'He says he is a widowed doctor.'],
    ['wrong number', 'Sorry, wrong number, but you seem nice.'],
    ['trading group', 'Join our trading group today.'],
  ])('finds %s', (_name, text) => {
    expect(groupHits(text, 'investment_romance').length).toBeGreaterThan(0);
  });

  it.each([
    ['club', 'Our garden club meets on Monday.'],
    ['savings rate', 'The savings account pays a 4% yearly rate.'],
    ['love from Dad', 'I miss you, call me tonight. Love, Dad.'],
    ['son abroad', 'My son works abroad and visits in May.'],
    ['statement', 'Your retirement statement is ready.'],
    ['zero balance', 'Zero balance due on your account.'],
    ['doctor visit', 'The doctor will see you at 3.'],
  ])('ignores %s', (_name, text) => {
    expect(groupHits(text, 'investment_romance')).toEqual([]);
  });
});
