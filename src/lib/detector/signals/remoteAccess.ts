import type { Signal } from '../types';
import { CL, g } from './shared';

const TOOLS = String.raw`(?:anydesk|any desk|teamviewer|team viewer|ultraviewer|logmein|screenconnect|connectwise|quick ?support|rustdesk|ammyy|supremo|splashtop|gotoassist|zoho assist)`;

/**
 * Remote access group. Someone who contacted you out of the blue and wants to see or
 * control your computer or phone is almost always a scam, so these are strong on their own.
 */
export const remoteAccessSignals: Signal[] = [
  {
    id: 'remote_access_request',
    group: 'remote_access',
    title: 'Wants control of your computer or phone',
    explanation: 'Someone who contacts you first and asks to take over your device is a warning sign.',
    weight: 0.9,
    hard: true,
    patterns: g(
      String.raw`\b(?:install|download|open|run|use|launch|start|go to|enter)\b${CL}{0,40}?\b${TOOLS}\b`,
      String.raw`\b(?:need|require|get|give|grant|allow|let|enable|want|wants|install)\b${CL}{0,30}?\bremote (?:access|control|desktop|support|connection)\b`,
      String.raw`\bso\s+(?:he|she|i|we|they)\s+(?:could|can|may|might)\s+(?:look|see|access|control|connect|fix|view|get)\b${CL}{0,30}?\b(?:computer|laptop|screen|device|phone|pc|remotely)\b`,
      String.raw`\bfix\s+(?:it|this|that|the problem|your computer|the issue)?\s*remotely\b|\bremotely\b${CL}{0,15}?\b(?:fix|connect|access|control)\b`,
      String.raw`\bwhile\s+(?:he|she|i|we|they)\s+(?:watch|watched|watching|see|sees|saw)\b${CL}{0,20}?\b(?:screen|you)\b`,
    ),
  },
  {
    id: 'install_software_request',
    group: 'remote_access',
    title: 'Asks you to install a program',
    explanation: 'A caller who asks you to install software is often trying to get into your device.',
    weight: 0.6,
    patterns: g(
      String.raw`\b(?:asked|told|wanted|want|asks|tells|needs?|ask|tell|have|had)\b${CL}{0,25}?\b(?:install|download)\b${CL}{0,30}?\b(?:program|software|app|application|tool|extension)\b`,
    ),
  },
];
