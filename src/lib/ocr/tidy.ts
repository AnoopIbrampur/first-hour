const CLOCK = /^\d{1,2}:\d{2}(?:\s?[AP]M)?$/i;
const NETWORK = /^(?:LTE|5G|4G|3G|5G\s?UW|Wi-?Fi|SOS)$/i;
const BATTERY = /^\d{1,3}\s?%$/;
const URL_START = /^(?:https?:\/\/|www\.)\S*$/i;
const URL_JOINERS = /[/\-_=&?%#]$/;
const URL_CONTINUES = /^[/\-_=&?%#.]/;

function isStatusBarNoise(line: string): boolean {
  return CLOCK.test(line) || NETWORK.test(line) || BATTERY.test(line);
}

function joinLines(lines: string[]): string {
  let out = '';
  for (const line of lines) {
    if (!out) {
      out = line;
      continue;
    }
    const lastToken = out.slice(out.lastIndexOf(' ') + 1);
    const firstToken = line.split(' ')[0] ?? '';
    const urlBroken =
      URL_START.test(lastToken) && (URL_JOINERS.test(lastToken) || URL_CONTINUES.test(firstToken));
    out += (urlBroken ? '' : ' ') + line;
  }
  return out;
}

/** Cleans raw reader output into text a person can read over and fix. */
export function tidyText(raw: string): string {
  const lines = raw
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.replace(/[ \t]+/g, ' ').trim());

  // Only the first few non-empty lines can be a phone status bar.
  let seen = 0;
  const kept = lines.filter((l) => {
    if (!l) return true;
    seen += 1;
    return !(seen <= 3 && isStatusBarNoise(l));
  });

  const paragraphs: string[][] = [[]];
  for (const l of kept) {
    if (l) paragraphs[paragraphs.length - 1]?.push(l);
    else if ((paragraphs[paragraphs.length - 1]?.length ?? 0) > 0) paragraphs.push([]);
  }
  return paragraphs
    .filter((p) => p.length > 0)
    .map(joinLines)
    .join('\n\n');
}
