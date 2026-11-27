import { describe, expect, it } from 'vitest';

import { run } from './index';

function capture() {
  const out: string[] = [];
  const err: string[] = [];
  return { io: { out: (l: string) => out.push(l), err: (l: string) => err.push(l) }, out, err };
}

describe('pf-recover', () => {
  it('prints usage with no arguments', () => {
    const { io, out } = capture();
    expect(run([], io)).toBe(0);
    expect(out.join('\n')).toContain('Usage:');
  });

  it('fails clearly for commands that are not built yet', () => {
    const { io, err } = capture();
    expect(run(['export', 'x.age'], io)).toBe(2);
    expect(err[0]).toContain('F-IO-02');
  });
});
