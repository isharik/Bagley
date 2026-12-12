import { useEffect, useState } from 'react';
import { archivedSettlements } from './archive';
import type { WorkPassport } from './proof';
import { WorkReceipt } from './WorkReceipt';

export function ArchivedSettlements() {
  const [records, setRecords] = useState<WorkPassport[]>([]);
  useEffect(() => {
    let cancelled = false;
    void archivedSettlements()
      .then((value) => {
        if (!cancelled) setRecords(value);
      })
      .catch(() => {
        if (!cancelled) setRecords([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  if (!records.length) return null;
  return (
    <section aria-label="Archived Onyx settlement evidence">
      <h2>Inspect the recorded outcomes.</h2>
      <p>
        Read-only Onyx exports recorded 5 December 2026. Their terms and fingerprints are checked
        locally. These are historical evidence, not current network state or a fresh transaction
        verification. Refresh above to reconnect; Recheck below requires the public node.
      </p>
      {records.map((p) => (
        <WorkReceipt key={p.fingerprint} archived={p} />
      ))}
    </section>
  );
}
