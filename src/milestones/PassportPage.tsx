import { selectedNetwork, isMainnet } from '../networks';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  Download,
  FileCheck2,
  Link2,
  RotateCw,
  Upload,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { formatGnot } from '../domain';
import {
  MAX_PASSPORT_BYTES,
  loadPassport,
  parsePassport,
  passportUrl,
  verifyPassport,
  type Passport,
  type Verification,
} from './passport';
import './milestones.css';
import './passport.css';

const labels = {
  verified: 'Verified',
  mismatch: 'Mismatch',
  unavailable: 'Unavailable',
  observed: 'Observed now',
};
export default function PassportPage() {
  const readId = () => Number(location.hash.match(/^#\/passport\/([1-9]\d{0,14})$/)?.[1] ?? 0);
  const [id, setId] = useState(readId);
  const [passport, setPassport] = useState<Passport>();
  const [report, setReport] = useState<Verification>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const controller = useRef<AbortController | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const navigate = () => setId(readId());
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  useEffect(() => {
    const abort = new AbortController();
    controller.current = abort;
    if (id) void inspect((signal) => loadPassport(id, signal), abort);
    else {
      setPassport(undefined);
      setReport(undefined);
      setError('');
      setNotice('');
      setBusy(false);
    }
    return () => {
      abort.abort();
      controller.current?.abort();
    };
  }, [id]);

  async function inspect(
    source: (signal: AbortSignal) => Promise<Passport>,
    abort = new AbortController(),
  ) {
    if (controller.current !== abort) controller.current?.abort();
    // The initial route load passes the same controller installed by the effect.
    const active = abort.signal.aborted ? new AbortController() : abort;
    controller.current = active;
    setBusy(true);
    setPassport(undefined);
    setReport(undefined);
    setError('');
    setNotice('');
    try {
      const next = await source(active.signal);
      if (active.signal.aborted) return;
      setPassport(next);
      const result = await verifyPassport(next, active.signal);
      if (!active.signal.aborted) setReport(result);
    } catch (e) {
      if (!active.signal.aborted)
        setError(e instanceof Error ? e.message : 'Could not inspect this passport.');
    } finally {
      if (!active.signal.aborted) setBusy(false);
    }
  }
  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await inspect(async () => {
      if (file.size > MAX_PASSPORT_BYTES) throw new Error('Passport exceeds the 64 KiB limit.');
      return parsePassport(await file.text());
    });
  }
  function download() {
    if (!passport) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(passport, null, 2) + '\n'], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `bagley-settlement-${passport.milestone.ID}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice('Passport downloaded. Import it here later to check it against live records again.');
  }
  const m = passport?.milestone;
  const failed = report?.checks.some((c) => c.state === 'mismatch');
  const incomplete = report?.checks.some(
    (c) => c.name !== 'GitHub now' && c.state === 'unavailable',
  );
  const heading = busy
    ? 'Checking public records…'
    : error
      ? 'This evidence could not be verified.'
      : !report
        ? 'Evidence you can take with you.'
        : failed
          ? 'Evidence does not match.'
          : incomplete
            ? 'Verification is incomplete.'
            : 'The settlement checks out.';
  return (
    <div className="milestone-app passport-app">
      <a className="skip-link" href="#passport-main">
        Skip to verification
      </a>
      <header className="milestone-header">
        <a href="#/" aria-label="Bagley home">
          <Logo size={34} />
        </a>
        <nav aria-label="Passport navigation">
          <a href="#/milestones">Contributor work</a>
          <a href="#/passport" aria-current="page">
            Settlement Passport
          </a>
        </nav>
        <span className="network-tag">{selectedNetwork.label} · Read only</span>
      </header>
      <main className="passport-main" id="passport-main" tabIndex={-1}>
        <a className="passport-back" href={m ? `#/milestones/${m.ID}` : '#/milestones'}>
          <ArrowLeft size={15} /> Back to contributor work
        </a>
        <div className="passport-intro">
          <span className="mile-kicker">
            <FileCheck2 size={16} /> SETTLEMENT PASSPORT
          </span>
          <h1>{heading}</h1>
          <p>
            Trace accepted code to its payment and independent receipt. Export the evidence. Check
            it again, without a wallet.
          </p>
          <div className="mile-actions">
            <button
              className="mile-button primary"
              disabled={busy}
              onClick={() => fileInput.current?.click()}
            >
              <Upload size={16} /> Import passport
            </button>
            {!m && !busy && (
              <button
                className="mile-button outline"
                onClick={() => void inspect((signal) => loadPassport(2, signal))}
              >
                Inspect live example <ArrowUpRight size={16} />
              </button>
            )}
            {passport && (
              <>
                <button className="mile-button outline" disabled={busy} onClick={download}>
                  <Download size={16} /> Download JSON
                </button>
                <button
                  className="mile-button outline"
                  disabled={busy}
                  onClick={() =>
                    void navigator.clipboard
                      .writeText(passportUrl(passport.milestone.ID))
                      .then(() =>
                        setNotice(
                          'Verification link copied. The link loads the live record, not the imported file.',
                        ),
                      )
                      .catch(() =>
                        setNotice('Clipboard unavailable. Copy the page address instead.'),
                      )
                  }
                >
                  <Link2 size={16} /> Copy live link
                </button>
                <button
                  className="mile-button outline"
                  disabled={busy}
                  onClick={() => void inspect(() => Promise.resolve(passport))}
                >
                  <RotateCw size={16} /> Check again
                </button>
              </>
            )}
          </div>
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            aria-label="Import settlement passport JSON"
            hidden
            onChange={(e) => void importFile(e)}
          />
        </div>
        <div role="status" aria-live="polite">
          {notice && <p className="passport-notice">{notice}</p>}
          {busy && (
            <p className="passport-notice">
              Checking selected network state, transaction events and the original Threads post…
            </p>
          )}
        </div>
        {error && (
          <p className="passport-error" role="alert">
            <CircleAlert size={18} /> {error}
          </p>
        )}
        {passport && m && (
          <>
            <section className="passport-record" aria-label="Settlement evidence">
              <div>
                <span className="mile-kicker">
                  MILESTONE {m.ID} · {passport.project.Repository}
                </span>
                <h2>{m.Title}</h2>
                <p>{m.Deliverable}</p>
              </div>
              <div className="passport-amount">
                <strong>
                  {formatGnot(m.Amount)} <small>GNOT</small>
                </strong>
                <span>Recorded {isMainnet ? 'mainnet' : 'testnet'} settlement</span>
              </div>
              <dl className="passport-facts">
                <div>
                  <dt>Contributor</dt>
                  <dd>{m.Contributor}</dd>
                </div>
                <div>
                  <dt>Sponsor</dt>
                  <dd>{m.Sponsor}</dd>
                </div>
                <div>
                  <dt>Reviewer</dt>
                  <dd>{passport.project.Reviewer}</dd>
                </div>
                <div>
                  <dt>Approved commit · revision {m.Revision}</dt>
                  <dd>
                    <a
                      href={`https://github.com/${passport.project.Repository}/commit/${m.Commit}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {m.Commit} ↗
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>Settlement height</dt>
                  <dd>{m.ReceiptHeight.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>External receipt</dt>
                  <dd>
                    <a
                      href={`${selectedNetwork.web}/${passport.threadsRealm.replace('gno.land/', '')}:thread/${m.Receipt}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Gno Threads #{m.Receipt} ↗
                    </a>
                  </dd>
                </div>
              </dl>
              <details>
                <summary>Bundle fingerprint and source records</summary>
                <p>
                  SHA-256 detects changes to this file. It is not a signature or a blockchain proof.
                </p>
                <code>{passport.fingerprint}</code>
                <p>
                  Milestone realm: <code>{passport.realm}</code>
                </p>
                <p>
                  Terms digest: <code>{m.Digest}</code>
                </p>
                <p>
                  Submission digest: <code>{m.Evidence}</code>
                </p>
              </details>
            </section>
            {report && (
              <section className="passport-checks" aria-label="Live verification results">
                <div className="passport-checks-title">
                  <h2>Independent record checks</h2>
                  <span>Checked {new Date(report.checkedAt).toLocaleString()}</span>
                </div>
                <ul>
                  {report.checks.map((c) => (
                    <li key={c.name} data-state={c.state}>
                      {c.state === 'verified' ? (
                        <CheckCircle2 size={20} />
                      ) : (
                        <CircleAlert size={20} />
                      )}
                      <div>
                        <h3>{c.name}</h3>
                        <p>{c.detail}</p>
                      </div>
                      <span className="passport-state">{labels[c.state]}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
        {!passport && !busy && !error && (
          <div className="passport-empty">
            <FileCheck2 size={38} />
            <h2>One file. A checkable history.</h2>
            <p>
              Import an existing passport or inspect milestone #2. Files are parsed locally;
              verification queries the fixed public RPC for the selected network and GitHub API. The
              file itself is never uploaded.
            </p>
          </div>
        )}
        <aside className="passport-trust">
          <h2>What these checks establish</h2>
          <p>
            Bagley compares the bundle with public chain records and checks that the payout,
            publication and settlement events appear in the same successful transaction. Checks rely
            on the configured public RPC; this is not a light client or a validator-signature proof.
            A reviewer’s acceptance does not prove code quality or ownership of a GitHub account.
          </p>
          <p>
            GitHub status is a separate observation. A later PR change does not rewrite the
            historical approval. An unavailable service never counts as verified.
          </p>
        </aside>
        <footer className="passport-footer">
          <span>Bagley · Exact-commit payments. Independently verifiable receipts.</span>
          <a
            href="https://github.com/isharik/Bagley/blob/main/docs/SETTLEMENT-PASSPORT.md"
            target="_blank"
            rel="noreferrer"
          >
            Verification specification ↗
          </a>
        </footer>
      </main>
    </div>
  );
}
