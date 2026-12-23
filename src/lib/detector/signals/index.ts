import type { Signal } from '../types';
import { credentialsSignals } from './credentials';
import { impersonationSignals } from './impersonation';
import { investmentRomanceSignals } from './investmentRomance';
import { moveAppSignals } from './moveApp';
import { paymentSignals } from './payment';
import { prizeRefundSignals } from './prizeRefund';
import { remoteAccessSignals } from './remoteAccess';
import { secrecySignals } from './secrecy';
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
];

export {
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
