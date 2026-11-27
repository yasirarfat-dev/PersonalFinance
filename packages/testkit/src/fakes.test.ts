import { describe, expect, it } from 'vitest';

import { createFixedClock, createSequentialIds } from './index';

describe('testkit fakes', () => {
  it('fixed clock only moves when advanced', () => {
    const clock = createFixedClock(1_000, '2026-11-26');
    clock.advance(500);
    expect(clock.now()).toBe(1_500);
    expect(clock.today()).toBe('2026-11-26');
  });

  it('sequential ids are deterministic', () => {
    const ids = createSequentialIds();
    expect(ids.next()).toBe('00000000-0000-7000-8000-000000000001');
    expect(ids.next()).toBe('00000000-0000-7000-8000-000000000002');
  });
});
