import type { Signal } from '../types';
import { credentialsSignals } from './credentials';
import { impersonationSignals } from './impersonation';
import { investmentRomanceSignals } from './investmentRomance';
import { linkAskSignals } from './linkAsk';
import { moveAppSignals } from './moveApp';
import { paymentSignals } from './payment';
import { prizeRefundSignals } from './prizeRefund';
import { remoteAccessSignals } from './remoteAccess';
import { secrecySignals } from './secrecy';
import { threatSignals } from './threat';
import { urgencySignals } from './urgency';

export const allSignals: Signal[] = [
  ...urgencySignals,
  ...secrecySignals,
  ...paymentSignals,
  ...credentialsSignals,
  ...remoteAccessSignals,
  ...impersonationSignals,
  ...prizeRefundSignals,
  ...investmentRomanceSignals,
  ...moveAppSignals,
  ...linkAskSignals,
  ...threatSignals,
];

export {
  threatSignals,
  linkAskSignals,
  credentialsSignals,
  impersonationSignals,
  investmentRomanceSignals,
  moveAppSignals,
  paymentSignals,
  prizeRefundSignals,
  remoteAccessSignals,
  secrecySignals,
  urgencySignals,
};

import type { Concept } from '../concepts';
import { credentialsConcepts } from './credentialsConcepts';
import { impersonationConcepts } from './impersonationConcepts';
import { investmentRomanceConcepts } from './investmentRomanceConcepts';
import { moveAppConcepts } from './moveAppConcepts';
import { paymentConcepts } from './paymentConcepts';
import { prizeRefundConcepts } from './prizeRefundConcepts';
import { remoteAccessConcepts } from './remoteAccessConcepts';

export const allConcepts: Concept[] = [
  ...paymentConcepts,
  ...credentialsConcepts,
  ...remoteAccessConcepts,
  ...impersonationConcepts,
  ...prizeRefundConcepts,
  ...investmentRomanceConcepts,
  ...moveAppConcepts,
];
