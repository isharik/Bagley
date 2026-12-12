import first from '../../docs/evidence/work-passport-1.json';
import browser from '../../docs/evidence/work-passport-7.json';
import { parseWorkPassport } from './proof';
import { isMainnet } from '../networks';

// These exports were recorded on December 5. They never substitute for live state.
export async function archivedSettlements() {
  if (isMainnet) return [];
  return Promise.all([browser, first].map((p) => parseWorkPassport(JSON.stringify(p))));
}
