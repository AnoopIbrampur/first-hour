import { describe, expect, it } from 'vitest';
import { rulesDetector } from './rulesDetector';
import type { CheckResult, InputKind, RiskLevel } from './types';

function run(text: string, kind: InputKind = 'message'): CheckResult {
  return rulesDetector.check({ text, kind }) as CheckResult;
}
function level(text: string, kind: InputKind = 'message'): RiskLevel | 'cannot_judge' {
  const r = run(text, kind);
  return r.status === 'judged' ? r.level : 'cannot_judge';
}

describe('concept detectors: serious scams reach high', () => {
  // The first seven are the lead's probes. The rest use new wording of the same ideas.
  it.each<[string, InputKind, string]>([
    ['cash for safekeeping', 'call', 'Lady called from the bank fraud team. Said an employee was stealing and asked him to withdraw his savings and give it to an officer who would come by for safekeeping.'],
    ['code asked for by the caller', 'call', 'He got a text with six numbers and then the man on the phone asked what the numbers were.'],
    ['remote session plus refund', 'call', 'A nice man from Microsoft helped her fix a virus. He is still connected to her laptop and asked her to log into her bank to get a refund.'],
    ['relative in trouble', 'call', 'Resident got a call from someone saying his grandson crashed a car and he had to bring $8,000 to a lawyer in the parking lot. They told him not to mention it to his daughter.'],
    ['agent collects savings', 'message', 'Sir, this is the Treasury enforcement unit. Your name appears on a money laundering file. Withdraw your savings from the bank and place it in an envelope for our agent to collect and verify.'],
    ['crypto machine', 'call', 'Mrs Lee was told by an officer on the phone that her accounts were frozen and she should drive to the bitcoin teller at the pharmacy and put in her cash.'],
    ['relative stranded', 'message', 'My cousin messaged saying he lost his wallet on holiday and the hotel will not let him leave unless a deposit is wired today. He asked me not to say anything to Auntie.'],
    ['take over the mouse', 'call', 'The man from tech support asked her to open a website and enter a number so he could take over her mouse and fix the router.'],
    ['cards, scratch, photos', 'message', "Hi it's Dave from the office. I'm stuck in a meeting. Could you get me a few Amazon cards, scratch off the code on the back and text me the photos? I'll pay you back tonight."],
  ])('%s', (_name, kind, text) => {
    expect(level(text, kind)).toBe('high');
  });

  it('rates the online partner and the wrong-number investor at least careful', () => {
    expect(['careful', 'high']).toContain(level('I really enjoyed our chats these past weeks my love. The customs office is holding my equipment and I need 2,300 to release it. I will repay you when I arrive.'));
    expect(['careful', 'high']).toContain(level('Hello, is this Karen? Sorry wrong number! You seem kind. I am Lily, I work in finance in Singapore. Do you invest? My uncle teaches me gold trading, very steady profit.'));
  });

  it('rates less obvious scams at least careful', () => {
    for (const t of [
      'Congrats! You were picked for a $1000 store reward. Just cover the small handling fee at rewards-claim.example to receive it.',
      'Your Medicare is being replaced. Please reply with your Medicare ID and birth date so we can ship the new plastic card.',
      'The nurse said someone from the hospital billing office phoned and said her husband owes 4000 for surgery and the account would go to collections today unless she paid with a card number over the phone.',
    ]) {
      expect(['careful', 'high']).toContain(level(t, 'call'));
    }
  });
});

describe('concept detectors: genuine uses stay quiet', () => {
  it.each<[string, InputKind, string]>([
    ['repairs notice', 'message', 'URGENT: water will be shut off in Building B today from 1 to 3 pm for repairs. Sorry for the short notice.'],
    ['planned elevator and water', 'message', 'Dear residents: the elevator will be out of order from 2 to 4 pm for repairs. The water in Building A will be turned off at the same time.'],
    ['pharmacy driver', 'call', 'The pharmacy called to say her prescription is ready and the delivery driver will bring it Thursday. No payment needed at the door.'],
    ['small sum from grandson', 'call', 'My grandson asked if I could send him 50 dollars for his textbook. I said I would mail a check after talking with his mother.'],
    ['building tech with wifi', 'call', 'Tech support from the building came to update the printer. He asked her to type the wifi password herself and left.'],
    ['own gift card balance', 'message', 'Your gift card balance is $25. Use it at any Maple store before the end of the year.'],
    ['ATM hours', 'message', 'Reminder: the bank branch on Main St is closed Monday. Withdraw cash from the ATM in the lobby if you need it before Tuesday.'],
    ['birthday gift cards', 'message', 'I bought two gift cards for the grandchildren and will give them out at the birthday lunch on Sunday.'],
    ['scam warning', 'message', 'Scam alert: someone has been calling residents pretending to be the bank and asking people to take out cash. Please hang up and call the number on your card. Do not give anyone money.'],
    ['delivered code', 'message', 'Your verification code is 482913. It expires in 10 minutes. Never share this code with anyone.'],
    ['user typed own code', 'call', 'She said she was signing in on her tablet, got a text with a code, and typed it into the same screen herself. Nothing was asked of anyone on the phone.'],
  ])('%s', (_name, kind, text) => {
    expect(level(text, kind)).toBe('none_found');
  });
});

describe('next steps for handing over money', () => {
  it('tells the person not to hand over cash, gold or cards', () => {
    const r = run('Withdraw your balance in bills today and give it to our bonded runner for safekeeping.');
    if (r.status !== 'judged') throw new Error('expected a judgement');
    expect(r.level).toBe('high');
    expect(r.nextStep).toBe('Do not hand over any cash, gold or cards, and stop replying.');
  });

  it('puts "Call 911" first when someone is on the way or at the door', () => {
    const r = run('A man said her account was hacked and she should take out her savings in cash. A courier is on his way to her door to collect it.', 'call');
    if (r.status !== 'judged') throw new Error('expected a judgement');
    expect(r.nextStep).toBe('If you feel in danger, call 911. Do not hand over any cash, gold or cards, and hang up. Do not let them in.');
  });

  it('puts "Call 911" first for blackmail', () => {
    const r = run('I have recorded you on your webcam. Pay 1,200 in bitcoin or I send the video to your contacts.');
    if (r.status !== 'judged') throw new Error('expected a judgement');
    expect(r.nextStep.startsWith('If you feel in danger, call 911.')).toBe(true);
  });
});

describe('quotes stay exact for concept hits', () => {
  it('quotes the original text, including odd spacing and quote marks', () => {
    const text = "The  caller said the 'manager' wants him to send  back the extra  from his own savings, because  of an overpaid week by mistake.";
    const r = run(text, 'call');
    if (r.status !== 'judged') throw new Error('expected a judgement');
    expect(r.reasons.length).toBeGreaterThan(0);
    for (const reason of r.reasons) expect(text.slice(reason.start, reason.end)).toBe(reason.quote);
  });
});
