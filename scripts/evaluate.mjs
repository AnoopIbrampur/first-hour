// Usage: npm run evaluate -- dev|heldout|heldout-2|heldout-3
// Reads labelled messages, runs the rules detector, prints a confusion table.
// Saves nothing. The held-out set is for the lead to run once; it prints only ids and categories.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const set = process.argv[2];
if (!['dev', 'heldout', 'heldout-2', 'heldout-3'].includes(set)) {
  console.error('Usage: npm run evaluate -- dev|heldout|heldout-2|heldout-3');
  process.exit(2);
}
const root = fileURLToPath(new URL('..', import.meta.url));
const dir = `${root}data/${set}`;
const files = readdirSync(dir).filter((f) => /^messages.*\.json$/.test(f)).sort();
if (files.length === 0) {
  console.error(`No messages*.json files in data/${set}`);
  process.exit(2);
}

const messages = [];
for (const f of files) {
  const bytes = readFileSync(`${dir}/${f}`);
  console.log(`input ${set}/${f}  sha256 ${createHash('sha256').update(bytes).digest('hex')}`);
  messages.push(...JSON.parse(bytes.toString('utf8')));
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
  const { rulesDetector } = await server.ssrLoadModule('/src/lib/detector/index.ts');
  const rows = messages.map((m) => {
    const r = rulesDetector.check({ text: m.text, kind: m.kind });
    return { m, level: r.status === 'judged' ? r.level : 'cannot_judge' };
  });
  const scams = rows.filter((r) => r.m.label === 'scam');
  const genuine = rows.filter((r) => r.m.label === 'genuine');
  const n = (list, ...levels) => list.filter((r) => levels.includes(r.level)).length;

  console.log(`\n${set}: ${messages.length} messages (${scams.length} scam, ${genuine.length} genuine)\n`);
  console.log('                      high  careful  none_found  cannot_judge');
  for (const [name, list] of [['scams', scams], ['genuine', genuine]]) {
    const cells = ['high', 'careful', 'none_found', 'cannot_judge'].map((l) => String(n(list, l)));
    console.log(`${name.padEnd(18)}${cells.map((c, i) => c.padStart([6, 10, 12, 14][i])).join('')}`);
  }
  const flagged = n(scams, 'high', 'careful');
  console.log(`\nscams flagged (careful or high): ${flagged}/${scams.length}`);
  console.log(`genuine rated high:    ${n(genuine, 'high')}/${genuine.length}`);
  console.log(`genuine rated careful: ${n(genuine, 'careful')}/${genuine.length}`);
  console.log(`cannot judge:          ${n(rows, 'cannot_judge')}/${rows.length}`);

  const missed = scams.filter((r) => r.level !== 'high' && r.level !== 'careful');
  const wrong = genuine.filter((r) => r.level === 'high');
  const careful = genuine.filter((r) => r.level === 'careful');
  if (set === 'dev') {
    console.log('\nMissed scams:');
    for (const r of missed) console.log(`  ${r.m.id} [${r.m.category}] ${r.level}: ${r.m.text.slice(0, 100).replace(/\s+/g, ' ')}`);
    console.log('Genuine rated high:');
    for (const r of wrong) console.log(`  ${r.m.id} [${r.m.category}]: ${r.m.text.slice(0, 100).replace(/\s+/g, ' ')}`);
    console.log('Genuine rated careful:');
    for (const r of careful) console.log(`  ${r.m.id} [${r.m.category}]`);
  } else {
    console.log('\nMisses (ids and categories only):');
    for (const r of [...missed, ...wrong]) console.log(`  ${r.m.id} [${r.m.category}] ${r.m.label} -> ${r.level}`);
  }

  // Danger set: does the next step put 911 first when someone is at risk?
  if (existsSync(`${dir}/danger.json`)) {
    const bytes = readFileSync(`${dir}/danger.json`);
    const list = JSON.parse(bytes.toString('utf8')).map((m) => {
      const r = rulesDetector.check({ text: m.text, kind: m.kind });
      return { m, urgent: r.status === 'judged' && /\b911\b/.test(r.nextStep), level: r.status === 'judged' ? r.level : 'cannot_judge' };
    });
    const danger = list.filter((r) => r.m.label === 'danger');
    const ordinary = list.filter((r) => r.m.label === 'ordinary');
    console.log(`\ninput ${set}/danger.json  sha256 ${createHash('sha256').update(bytes).digest('hex')}`);
    console.log(`danger, next step says 911:   ${danger.filter((r) => r.urgent).length}/${danger.length}`);
    console.log(`ordinary, next step says 911: ${ordinary.filter((r) => r.urgent).length}/${ordinary.length}`);
    console.log('Wrong (ids and categories only):');
    for (const r of list.filter((x) => x.urgent !== (x.m.label === 'danger'))) console.log(`  ${r.m.id} [${r.m.category}] ${r.m.label} -> ${r.level}`);
  }
} finally {
  await server.close();
}
