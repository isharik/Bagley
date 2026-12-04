import { it, expect } from 'vitest';
import { initialRehearsal, applyRehearsal, PEOPLE } from './rehearsal';
it('does not commit any simulated state when the final effect fails', async () => {
  const state = await initialRehearsal();
  state.agreements[0].approvals = PEOPLE.map((p) => p.address);
  const before = JSON.stringify(state);
  expect(() => applyRehearsal(state, '1', PEOPLE[0].address, 'execute', true)).toThrow(
    'No payment',
  );
  expect(JSON.stringify(state)).toBe(before);
  const next = applyRehearsal(state, '1', PEOPLE[0].address, 'execute');
  expect(next.agreements[0].executed).toBe(true);
  expect(state.agreements[0].executed).toBe(false);
});
