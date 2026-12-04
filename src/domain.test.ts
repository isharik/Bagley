import { describe, it, expect } from 'vitest';
import { parseGnot, formatGnot, statusOf, requireAction, type Agreement } from './domain';
const base: Agreement = {
  id: '1',
  title: 'Launch',
  description: '',
  sponsor: 'alice',
  contributor: 'dev',
  projectOwner: 'bob',
  curator: 'cara',
  project: 'sample',
  role: 'maintainer',
  amount: '1000000',
  deadline: 2000,
  version: 1,
  digest: '',
  createdAt: 1,
  approvals: [],
  funded: false,
  executed: false,
  cancelled: false,
  withdrawn: false,
};
describe('exact native coin accounting', () => {
  it('never rounds decimal input', () => {
    expect(parseGnot('0.000001')).toBe(1n);
    expect(parseGnot('100.123456')).toBe(100123456n);
    expect(formatGnot('100123456')).toBe('100.123456');
  });
  it.each(['0', '-1', '1e3', '1.0000001', 'NaN', '1000001', '01', ' 1'])(
    'rejects unsafe amount %s',
    (s) => expect(() => parseGnot(s)).toThrow(),
  );
});
describe('agreement lifecycle', () => {
  it('requires every distinct signer and deposit', () => {
    expect(statusOf({ ...base, approvals: ['alice', 'bob', 'cara'] }, 1000)).toBe('open');
    expect(statusOf({ ...base, funded: true, approvals: ['alice', 'bob'] }, 1000)).toBe('open');
    expect(statusOf({ ...base, funded: true, approvals: ['alice', 'bob', 'cara'] }, 1000)).toBe(
      'ready',
    );
  });
  it('expiry wins over collected approvals', () =>
    expect(statusOf({ ...base, funded: true, approvals: ['alice', 'bob', 'cara'] }, 2000)).toBe(
      'expired',
    ));
  it('does not expose withdrawal while a live commitment exists', () =>
    expect(() => requireAction({ ...base, funded: true }, 'alice', 'withdraw', 1000)).toThrow());
  it('lets only sponsor reclaim expired deposits', () => {
    expect(() => requireAction({ ...base, funded: true }, 'alice', 'withdraw', 3000)).not.toThrow();
    expect(() => requireAction({ ...base, funded: true }, 'bob', 'withdraw', 3000)).toThrow();
  });
  it('blocks foreign consent and replay', () => {
    expect(() => requireAction(base, 'dev', 'approve', 1000)).toThrow();
    expect(() => requireAction({ ...base, executed: true }, 'alice', 'execute', 1000)).toThrow();
  });
  it('rejects duplicate approval and unowned revocation', () => {
    expect(() =>
      requireAction({ ...base, approvals: ['alice'] }, 'alice', 'approve', 1000),
    ).toThrow();
    expect(() => requireAction(base, 'alice', 'revoke', 1000)).toThrow();
  });
});
