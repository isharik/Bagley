import { network } from './client';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  Download,
  FileCheck2,
  Link2,
  RotateCw,
  Upload,
} from 'lucide-react';
import type { WorkProject, WorkTask } from './model';
import {
  createWorkPassport,
  parseWorkPassport,
  verifyWorkPassport,
  type WorkPassport,
} from './proof';
import type { Verification } from '../milestones/passport';
export function WorkReceipt({
  task,
  project,
  archived,
}: {
  task?: WorkTask;
  project?: WorkProject;
  archived?: WorkPassport;
}) {
  const [passport, setPassport] = useState<WorkPassport>(),
    [report, setReport] = useState<Verification>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  const input = useRef<HTMLInputElement>(null),
    generation = useRef(0);
  async function inspect(source: () => Promise<WorkPassport>) {
    const request = ++generation.current;
    setBusy(true);
    setReport(undefined);
    setPassport(undefined);
    setError('');
    setNotice('');
    try {
      const value = await source();
      if (request !== generation.current) return;
      setPassport(value);
      const result = await verifyWorkPassport(value);
      if (request === generation.current) setReport(result);
    } catch (e) {
      if (request === generation.current)
        setError(e instanceof Error ? e.message : 'Could not inspect the passport.');
    } finally {
      if (request === generation.current) setBusy(false);
    }
  }
  useEffect(() => {
    if (archived) {
      setPassport(archived);
      setReport(undefined);
    } else if (task && project) void inspect(() => createWorkPassport(task, project));
    return () => {
      generation.current++;
    };
  }, [task, project, archived]);
  async function importFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file)
      await inspect(async () => {
        if (file.size > 65536) throw Error('Maximum file size is 64 KiB.');
        return parseWorkPassport(await file.text());
      });
  }
  function download() {
    if (!passport) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(passport, null, 2) + '\n'], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `bagley-contribution-${passport.settlement.ID}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice(
      'Passport downloaded. It contains immutable settlement evidence; later ratings and refund claims do not invalidate it.',
    );
  }
  const state = busy
    ? 'Checking public records…'
    : error
      ? 'Evidence could not be verified.'
      : !report
        ? archived
          ? 'Archived settlement evidence.'
          : 'A contribution record you can take with you.'
        : report.checks.some((c) => c.state === 'mismatch')
          ? 'The evidence does not match.'
          : report.checks.some((c) => c.name !== 'GitHub now' && c.state === 'unavailable')
            ? 'Verification is incomplete.'
            : 'The settlement checks out.';
  return (
    <article className="work-panel work-receipt">
      <span className="work-eyebrow">
        <FileCheck2 size={15} /> SETTLEMENT PASSPORT
      </span>
      <h2>{state}</h2>
      <p>
        Verify funded terms, the decision quorum and the exact payment/publication transaction. No
        wallet or API key required.
      </p>
      <div className="work-actions">
        <button className="work-button" disabled={busy} onClick={() => input.current?.click()}>
          <Upload size={15} /> Import passport
        </button>
        {passport && (
          <>
            <button className="work-button primary" disabled={busy} onClick={download}>
              <Download size={15} /> Download JSON
            </button>
            <button
              className="work-button subtle"
              disabled={busy}
              onClick={() => void inspect(() => Promise.resolve(passport))}
            >
              <RotateCw size={15} /> Recheck
            </button>
            <button
              className="work-button subtle"
              onClick={() => {
                const url = new URL(location.href);
                url.search = '';
                url.searchParams.set(
                  'network',
                  network.chainId === 'gnoland-1' ? 'mainnet' : 'onyx',
                );
                url.hash = `/work/tasks/${passport.settlement.ID}`;
                void navigator.clipboard
                  .writeText(url.href)
                  .then(() =>
                    setNotice(
                      'Live contribution link copied. Share the JSON separately to verify a particular file.',
                    ),
                  )
                  .catch(() => setNotice('Clipboard unavailable. Copy this page address.'));
              }}
            >
              <Link2 size={15} /> Copy live link
            </button>
          </>
        )}
      </div>
      <input
        ref={input}
        hidden
        type="file"
        accept=".json,application/json"
        aria-label="Import contribution passport"
        onChange={(e) => void importFile(e)}
      />
      {error && (
        <p className="work-alert" role="alert">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {passport && (
        <div className="work-proof-source">
          <a href={`#/work/tasks/${passport.settlement.ID}`}>
            Milestone #{passport.settlement.ID} · {passport.project.Repository}{' '}
            <ArrowUpRight size={14} />
          </a>
          <p>
            Revision {passport.settlement.Revision} · {passport.settlement.Commit}
          </p>
          <a
            href={`${network.web}/${passport.threadsRealm.replace('gno.land/', '')}:thread/${passport.settlement.Receipt}`}
            target="_blank"
            rel="noreferrer"
          >
            Original Threads receipt #{passport.settlement.Receipt} ↗
          </a>
        </div>
      )}
      {report && (
        <>
          <p className="work-proof-time">Checked {new Date(report.checkedAt).toLocaleString()}</p>
          <ul className="work-proof-checks">
            {report.checks.map((c) => (
              <li key={c.name} data-state={c.state}>
                {c.state === 'verified' ? <CheckCircle2 size={18} /> : <CircleAlert size={18} />}
                <div>
                  <strong>{c.name}</strong>
                  <p>{c.detail}</p>
                </div>
                <span>{c.state === 'observed' ? 'Observed now' : c.state}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <details>
        <summary>Verification and trust boundaries</summary>
        <p>
          These checks rely on the pinned public RPC, not a consensus light client. Councils are
          named decision-makers, and ratings are owner opinions. A fingerprint detects file changes;
          it is not a signature. Profiles and demo transactions do not establish independent
          adoption.
        </p>
        {passport && <code className="work-hash">{passport.fingerprint}</code>}
        <p>
          Refund claims and later owner feedback are deliberately excluded from the portable
          snapshot. The original funding, decision and payout remain bound to the passport.
        </p>
      </details>
    </article>
  );
}
