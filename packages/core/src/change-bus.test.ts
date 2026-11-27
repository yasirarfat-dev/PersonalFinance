import { describe, expect, it, vi } from 'vitest';

import { createChangeBus } from './index';

describe('ChangeBus', () => {
  it('delivers changes to subscribers until they unsubscribe', () => {
    const bus = createChangeBus();
    const listener = vi.fn();
    const unsubscribe = bus.subscribe(listener);

    bus.emit({ tables: ['entries'] });
    unsubscribe();
    bus.emit({ tables: ['entries'] });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({ tables: ['entries'] });
  });
});
