import { useEffect, useState } from 'react';
import { ArrowUpRight, Award } from 'lucide-react';
import { formatGnot, shortAddress } from '../domain';
import { profile } from './client';
import type { WorkProfile } from './model';

export function Contributors({ addresses }: { addresses: string[] }) {
  const [people, setPeople] = useState<WorkProfile[]>([]),
    [error, setError] = useState(false);
  const key = [...new Set(addresses)].sort().join(',');
  useEffect(() => {
    let current = true;
    setError(false);
    setPeople([]);
    if (key)
      void Promise.all(key.split(',').map((a) => profile(a)))
        .then((p) => {
          if (current)
            setPeople(
              p.sort((a, b) =>
                BigInt(a.Earned) === BigInt(b.Earned)
                  ? b.Contributions - a.Contributions
                  : BigInt(a.Earned) > BigInt(b.Earned)
                    ? -1
                    : 1,
              ),
            );
        })
        .catch(() => {
          if (current) setError(true);
        });
    return () => {
      current = false;
    };
  }, [key]);
  if (!key) return null;
  return (
    <section className="work-contributors" aria-label="Contributor standings">
      <div className="work-section-title">
        <div>
          <span className="work-eyebrow">REPUTATION WITH A SOURCE</span>
          <h2>
            <Award size={23} /> Contributors behind the work
          </h2>
        </div>
        <p>
          Contributors in the loaded milestones, ranked by recorded earnings. Totals come from this
          realm; names are self-declared.
        </p>
      </div>
      {error ? (
        <p role="status">Contributor statistics are temporarily unavailable.</p>
      ) : (
        <div className="work-contributor-grid">
          {people.slice(0, 6).map((p, i) => (
            <a key={p.Address} href={'#/work/people/' + p.Address}>
              <span className="work-rank">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <strong>{p.Name || shortAddress(p.Address)}</strong>
                <small>
                  {p.Contributions} paid contributions ·{' '}
                  {p.RatingCount
                    ? (p.RatingTotal / p.RatingCount).toFixed(1) + ' / 5 owner rating'
                    : 'No owner ratings'}
                </small>
              </div>
              <b>{formatGnot(p.Earned)} GNOT</b>
              <ArrowUpRight size={16} />
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
