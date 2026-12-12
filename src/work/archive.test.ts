import { expect, it, vi } from 'vitest';
import { archivedSettlements } from './archive';
import { parseWorkPassport } from './proof';

it('validates archived exports without contacting GitHub or the chain', async () => {
  const fetcher = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
  try {
    const records = await archivedSettlements();
    expect(records.map((p) => p.settlement.ID)).toEqual([7, 1]);
    expect(records.every((p) => p.chainId === 'onyx-1' && p.settlement.State === 'settled')).toBe(
      true,
    );
    expect(fetcher).not.toHaveBeenCalled();
    const changed = structuredClone(records[0]);
    changed.settlement.Paid = '999999';
    await expect(parseWorkPassport(JSON.stringify(changed))).rejects.toThrow();
    changed.chainId = 'gnoland-1';
    await expect(parseWorkPassport(JSON.stringify(changed))).rejects.toThrow(/different network/);
  } finally {
    fetcher.mockRestore();
  }
});
