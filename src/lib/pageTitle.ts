import { config } from '@/config';

export function pageTitle(page: string): string {
  return `${page} | ${config.appName}`;
}
