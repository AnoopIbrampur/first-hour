import type { EventId, Helper, PaymentMethod, When } from '@/content/recovery';

export const EVENT_LABELS: Record<EventId, string> = {
  clicked_link: 'Clicked a link',
  shared_password: 'Shared a password',
  shared_code: 'Shared a one-time code',
  remote_access: 'Gave someone access to a computer or phone',
  shared_ssn_medicare: 'Shared a Social Security or Medicare number',
  shared_card_bank: 'Shared card or bank details',
  sent_money: 'Sent money',
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  card: 'Credit or debit card',
  bank_transfer: 'Bank transfer, Zelle, or wire',
  payment_app: 'Payment app, such as Venmo, Cash App, or PayPal',
  gift_card: 'Gift card',
  crypto: 'Crypto',
  cash_check: 'Cash or check',
};

export const WHEN_LABELS: Record<When, string> = {
  within_hour: 'Within the last hour',
  today: 'Earlier today',
  this_week: 'This week',
  earlier: 'Before this week',
};

export const HELPER_LABELS: Record<Helper, string> = {
  self: 'I am the person this happened to',
  family: 'I am a family member',
  staff: 'I am staff helping a resident',
};
