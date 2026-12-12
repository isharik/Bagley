import type { ReactNode } from 'react';
import {
  Coins,
  Users,
  FileText,
  ShieldCheck,
  Check,
  Link2,
  CheckCheck,
  Undo2,
  Wallet,
  Copy,
  ExternalLink,
  FlaskConical,
} from 'lucide-react';
import {
  formatGnot,
  participants,
  shortAddress,
  statusOf,
  type Agreement,
  type NetworkConfig,
} from '../domain';
import { Avatar, Status } from './ui';
import type { Action, Mode, WorkspaceController } from '../hooks/useWorkspace';
interface Props {
  agreement: Agreement;
  controller: WorkspaceController;
  mode: Mode;
  config: NetworkConfig;
  onBack: () => void;
  onReview: () => void;
  onRevise: () => void;
  onCancel: () => void;
}
export function AgreementDetail({
  agreement: a,
  controller: c,
  mode,
  config,
  onBack,
  onReview,
  onRevise,
  onCancel,
}: Props) {
  const status = statusOf(a);
  const live = status === 'open' || status === 'ready';
  const events = c.rehearsal.events
    .filter((e) => e.agreementId === a.id)
    .slice()
    .reverse();
  const action = (kind: Action, fail = false) => void c.act(a, kind, fail);
  const people = [
    { name: 'Sponsor', address: a.sponsor, description: 'Provides the funding' },
    { name: 'Project owner', address: a.projectOwner, description: 'Authorizes the permission' },
    { name: 'Community curator', address: a.curator, description: 'Authorizes publication' },
  ];
  return (
    <>
      <button className="back-link" onClick={onBack}>
        All agreements
      </button>
      <section className="detail-heading">
        <div>
          <div className="eyebrow">
            BG-{a.id.padStart(3, '0')}
            <span>VERSION {a.version}</span>
          </div>
          <h1>{a.title}</h1>
          <p>{a.description || 'An agreement to act together.'}</p>
        </div>
        <Status agreement={a} />
      </section>
      <div className="detail-grid">
        <div>
          <section className="card">
            <div className="card-title">
              <h2>The agreement</h2>
              <span className="muted">All three effects execute together</span>
            </div>
            <Effect
              icon={<Coins size={20} />}
              title="Release the funding"
              detail={`${formatGnot(a.amount)} GNOT to ${shortAddress(a.contributor)}`}
              state={a.executed ? 'Released' : a.funded ? 'Deposit reserved' : 'Awaiting deposit'}
            />
            <Effect
              icon={<Users size={20} />}
              title="Grant project access"
              detail={`${a.role} role in ${a.project}`}
              state={
                a.executed
                  ? 'Granted'
                  : mode === 'live' && !a.roleAuthorized
                    ? 'Awaiting local consent'
                    : 'Bound to these terms'
              }
            />
            <Effect
              icon={<FileText size={20} />}
              title="Publish the collaboration"
              detail="An on-chain record authorized by the community curator"
              state={
                a.executed
                  ? 'Published'
                  : mode === 'live' && !a.publicationAuthorized
                    ? 'Awaiting local consent'
                    : 'Bound to these terms'
              }
            />
            <div className="card-bottom-note">
              <ShieldCheck size={16} />
              <span>
                {a.executed
                  ? 'All effects completed together.'
                  : 'A failed effect aborts execution. Gas fees still apply.'}
              </span>
            </div>
          </section>
          <section className="card participants-card">
            <div className="card-title">
              <h2>Independent approvals</h2>
              <span className="muted">{a.approvals.length} of 3</span>
            </div>
            {people.map((p) => (
              <div className="participant" key={p.name}>
                <Avatar address={p.address} />
                <div>
                  <strong>
                    {p.name}
                    {p.address === c.me && <em>You</em>}
                  </strong>
                  <small title={p.address}>
                    {shortAddress(p.address)} · {p.description}
                  </small>
                </div>
                <span
                  className={`approval-pill ${a.approvals.includes(p.address) ? 'approved' : ''}`}
                >
                  {a.approvals.includes(p.address) ? (
                    <>
                      <Check size={13} />
                      Approved
                    </>
                  ) : (
                    'Pending'
                  )}
                </span>
              </div>
            ))}
          </section>
          <section className="card terms-card">
            <div className="card-title">
              <h2>Exact terms</h2>
              <button
                className="text-button"
                onClick={() => void c.copy(JSON.stringify(a, null, 2))}
              >
                <Copy size={14} />
                Copy JSON
              </button>
            </div>
            <dl>
              <div>
                <dt>Agreement hash</dt>
                <dd className="hash">
                  {a.digest}
                  <button
                    className="icon-button"
                    onClick={() => void c.copy(a.digest)}
                    aria-label="Copy agreement hash"
                  >
                    <Copy size={14} />
                  </button>
                </dd>
              </div>
              <div>
                <dt>Expires</dt>
                <dd>{new Date(a.deadline).toLocaleString()}</dd>
              </div>
              <div>
                <dt>Project</dt>
                <dd>
                  {a.project} · {a.role}
                </dd>
              </div>
              <div>
                <dt>Execution scope</dt>
                <dd>
                  {mode === 'rehearsal'
                    ? 'Local rehearsal'
                    : `${config.chainId === 'gnoland-1' ? 'Gno mainnet' : 'Onyx testnet'} · ${config.chainId}`}
                </dd>
              </div>
            </dl>
            {mode === 'live' && (
              <a
                className="text-button"
                href={`${config.web}/${config.realm.replace('gno.land/', '')}:${a.id}`}
                target="_blank"
                rel="noreferrer"
              >
                Inspect directly on Gno.land
                <ExternalLink size={14} />
              </a>
            )}
          </section>
        </div>
        <aside className="detail-aside">
          <section className="card action-card">
            <div className={`outcome-icon ${a.executed ? 'done' : ''}`}>
              {a.executed ? <CheckCheck size={25} /> : <Link2 size={25} />}
            </div>
            <h2>
              {a.executed
                ? 'Committed together.'
                : status === 'ready'
                  ? 'Every promise is ready.'
                  : live
                    ? 'Everyone keeps control.'
                    : 'This agreement is closed.'}
            </h2>
            <p>
              {a.executed
                ? 'Funding, access, and publication completed as one outcome.'
                : status === 'ready'
                  ? 'Anyone can submit execution. Every authorization will be checked again.'
                  : 'Approvals apply only to these terms. Each application checks its local consent too.'}
            </p>
            {live && (
              <>
                {participants(a).includes(c.me) &&
                  (a.approvals.includes(c.me) ? (
                    <button
                      className="button full"
                      disabled={!!c.busy}
                      onClick={() => action('revoke')}
                    >
                      <Undo2 size={15} />
                      Revoke my approval
                    </button>
                  ) : (
                    <button className="button primary full" disabled={!!c.busy} onClick={onReview}>
                      <Check size={16} />
                      Review & approve
                    </button>
                  ))}
                {c.me === a.sponsor && !a.funded && (
                  <button
                    className="button full"
                    disabled={!!c.busy}
                    onClick={() => action('fund')}
                  >
                    <Wallet size={16} />
                    Reserve {formatGnot(a.amount)} GNOT
                  </button>
                )}
                <button
                  className="button primary full"
                  disabled={!!c.busy || status !== 'ready'}
                  onClick={() => action('execute')}
                >
                  <Link2 size={16} />
                  {c.busy === 'execute' ? 'Executing…' : 'Execute together'}
                </button>
                {status !== 'ready' && (
                  <small className="action-hint">
                    Requires all approvals, local consents, and the exact deposit.
                  </small>
                )}
                {c.me === a.sponsor && (
                  <div className="secondary-actions">
                    {!a.funded && <button onClick={onRevise}>Revise terms</button>}
                    <button onClick={onCancel}>Cancel agreement</button>
                  </div>
                )}
              </>
            )}
            {!live && a.funded && !a.withdrawn && c.me === a.sponsor && (
              <button
                className="button primary full"
                disabled={!!c.busy}
                onClick={() => action('withdraw')}
              >
                <Wallet size={16} />
                Withdraw deposit
              </button>
            )}
            {a.withdrawn && (
              <div className="refund-note">
                <Check size={15} />
                Deposit returned to sponsor
              </div>
            )}
            {mode === 'live' && !c.wallet && !a.executed && (
              <button className="button full" onClick={() => void c.connect()} disabled={!!c.busy}>
                <Wallet size={16} />
                Connect to participate
              </button>
            )}
          </section>
          {mode === 'rehearsal' && status === 'ready' && (
            <section className="rehearsal-test">
              <FlaskConical size={17} />
              <div>
                <strong>Try a failed final effect</strong>
                <p>
                  Simulate publication rejecting execution. The rehearsal state stays unchanged.
                </p>
                <button className="text-button" onClick={() => action('execute', true)}>
                  Test rollback
                </button>
              </div>
            </section>
          )}
          <section className="card activity-card">
            <h2>Agreement activity</h2>
            {mode === 'live' ? (
              <>
                <p className="muted">
                  Current confirmed state. The realm and execution block are the source of truth.
                </p>
                <div className="chain-receipt">
                  <ShieldCheck size={16} />
                  <span>
                    {a.executed
                      ? `Executed at block ${a.receiptHeight}`
                      : `Read from Onyx at block ${c.block || '…'}`}
                  </span>
                </div>
              </>
            ) : events.length ? (
              events.map((e) => (
                <div className="activity-item" key={e.id}>
                  <span className="activity-dot" />
                  <div>
                    <p>{e.detail}</p>
                    <small>
                      {new Date(e.at).toLocaleTimeString(undefined, {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      · Rehearsal
                    </small>
                  </div>
                </div>
              ))
            ) : (
              <p className="muted">Activity appears as you participate.</p>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
function Effect({
  icon,
  title,
  detail,
  state,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  state: string;
}) {
  return (
    <div className="effect">
      <span className="effect-icon">{icon}</span>
      <div>
        <strong>{title}</strong>
        <p>{detail}</p>
      </div>
      <small>{state}</small>
    </div>
  );
}
