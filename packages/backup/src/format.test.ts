import { describe, expect, it } from 'vitest';

import { BACKUP_FORMAT_VERSION } from './index';

describe('backup format', () => {
  it('starts at format_version 1 (data-formats.md)', () => {
    expect(BACKUP_FORMAT_VERSION).toBe(1);
  });
});
