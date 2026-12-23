import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { DemoProvider, tourPath, usePaths } from './demoMode';

const inTour = ({ children }: { children: ReactNode }) => <DemoProvider>{children}</DemoProvider>;

describe('usePaths', () => {
  it('leaves every address as it is outside the tour', () => {
    const { result } = renderHook(() => usePaths());
    for (const p of ['/recover', '/check', '/staff', '/staff/new', '/recover?step=plan', '/front-desk', '/']) {
      expect(result.current(p)).toBe(p);
    }
  });

  it('maps the real pages to the tour inside it', () => {
    const { result } = renderHook(() => usePaths(), { wrapper: inTour });
    expect(result.current('/recover')).toBe('/demo/plan');
    expect(result.current('/check')).toBe('/demo/check');
    expect(result.current('/staff')).toBe('/demo/staff');
    expect(result.current('/front-desk')).toBe('/demo/front-desk');
  });

  it('keeps sub-paths and queries', () => {
    const { result } = renderHook(() => usePaths(), { wrapper: inTour });
    expect(result.current('/staff/new')).toBe('/demo/staff/new');
    expect(result.current('/staff/abc-123')).toBe('/demo/staff/abc-123');
    expect(result.current('/recover?step=plan')).toBe('/demo/plan?step=plan');
  });

  it('matches whole path parts only', () => {
    expect(tourPath('/recovery')).toBe('/recovery');
    expect(tourPath('/staffing')).toBe('/staffing');
    expect(tourPath('/staffing/new')).toBe('/staffing/new');
    expect(tourPath('/checklist')).toBe('/checklist');
    expect(tourPath('/communities')).toBe('/communities');
    expect(tourPath('/')).toBe('/');
    expect(tourPath('/demo/plan')).toBe('/demo/plan');
  });
});
