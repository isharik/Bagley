import { expect, it } from 'vitest';
import { loadPassport, verifyPassport } from './passport';

it.skipIf(process.env.BAGLEY_LIVE !== '1')(
  'checks milestone #2 against public Onyx and GitHub services',
  async () => {
    const passport = await loadPassport(2);
    const result = await verifyPassport(passport);
    console.info(JSON.stringify({ fingerprint: passport.fingerprint, ...result }, null, 2));
    expect(result.checks.slice(0, 5).map((c) => c.state)).toEqual(Array(5).fill('verified'));
  },
  60000,
);
