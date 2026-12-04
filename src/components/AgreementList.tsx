import { useState } from 'react';
import {
  FileText,
  CheckCheck,
  ChevronRight,
  Plus,
  Search,
  RefreshCw,
  ShieldCheck,
  Coins,
  Users,
  Link2,
} from 'lucide-react';
import { formatGnot, participants, statusOf, type Agreement } from '../domain';
import { Avatar, Status } from './ui';
import type { WorkspaceController, Mode } from '../hooks/useWorkspace';
interface Props {
  controller: WorkspaceController;
  mode: Mode;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onGuide: () => void;
  onRehearsal: () => void;
}
export function AgreementList({
  controller: c,
  mode,
  onSelect,
  onCreate,
  onGuide,
  onRehearsal,
}: Props) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const all = c.agreements;
  const filtered = all.filter(
    (a) =>
      (filter === 'all' ||
        (filter === 'active' && ['open', 'ready'].includes(statusOf(a))) ||
        (filter === 'executed' && a.executed) ||
        (filter === 'mine' &&
          statusOf(a) === 'open' &&
          participants(a).includes(c.me) &&
          !a.approvals.includes(c.me))) &&
      `${a.title} ${a.project} ${a.id}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <section className="page-heading">
        <div>
          <div className="eyebrow">A BETTER WAY TO AGREE</div>
          <h1>Commit together.</h1>
          <p>
            Funding, permissions, and publication.
            <br />
            One shared outcome, with everyone’s consent.
          </p>
        </div>
        <button className="button primary" onClick={onCreate}>
          <Plus size={17} />
          New agreement
        </button>
      </section>
      <section className="explainer-card">
        <div className="explainer-copy">
          <span className="small-label">THE BAGLEY GUARANTEE</span>
          <h2>No one has to go first.</h2>
          <p>
            Each person approves the exact terms. When every promise is ready, one transaction makes
            them happen.
          </p>
          <button className="text-button" onClick={onGuide}>
            Understand the protocol
            <ChevronRight size={15} />
          </button>
        </div>
        <div
          className="promise-diagram"
          aria-label="Funding and application permissions execute together"
        >
          <div className="promise-node">
            <Coins size={20} />
            <span>Funding</span>
            <small>Reserved</small>
          </div>
          <span className="diagram-line" />
          <div className="diagram-center">
            <Link2 size={22} />
            <span>One agreement</span>
            <small>ALL OR NOTHING</small>
          </div>
          <span className="diagram-line" />
          <div className="promise-stack">
            <div>
              <Users size={16} />
              <span>Project access</span>
            </div>
            <div>
              <FileText size={16} />
              <span>Publication</span>
            </div>
          </div>
        </div>
      </section>
      <div className="list-heading">
        <h2>
          Your agreements <span>{all.length}</span>
        </h2>
        <div className="list-summary">
          <span>{all.filter((a) => ['open', 'ready'].includes(statusOf(a))).length} active</span>
          <i />
          <span>{all.filter((a) => a.executed).length} executed</span>
          {mode === 'live' && (
            <button
              className="icon-button"
              disabled={c.loading}
              aria-label="Refresh agreements"
              onClick={() => void c.refresh().catch((e) => c.setError(e.message))}
            >
              <RefreshCw size={15} className={c.loading ? 'spin' : ''} />
            </button>
          )}
        </div>
      </div>
      <section className="agreements-panel">
        <div className="table-toolbar">
          <div className="filter-tabs" role="group" aria-label="Filter agreements">
            {[
              ['all', 'All agreements'],
              ['active', 'Active'],
              ['executed', 'Executed'],
              ['mine', 'Needs my attention'],
            ].map(([id, label]) => (
              <button
                key={id}
                aria-pressed={filter === id}
                className={filter === id ? 'selected' : ''}
                onClick={() => setFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="search">
            <Search size={16} />
            <input
              aria-label="Search agreements"
              placeholder="Search agreements…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>
        <div className="table-labels">
          <span>AGREEMENT</span>
          <span>COMMITMENT</span>
          <span>PARTICIPANTS</span>
          <span>STATUS</span>
          <span />
        </div>
        {filtered.map((a) => (
          <AgreementRow key={a.id} agreement={a} onSelect={() => onSelect(a.id)} />
        ))}
        {filtered.length === 0 && (
          <div className="empty-state">
            <FileText size={28} />
            <h3>
              {c.loading
                ? 'Reading the agreement realm'
                : search
                  ? 'No matching agreements'
                  : 'A shared outcome starts here'}
            </h3>
            <p>
              {search
                ? 'Try another name or project ID.'
                : 'Create an agreement or explore the workflow in Rehearsal.'}
            </p>
            <button className="button" onClick={() => (search ? setSearch('') : onRehearsal())}>
              {search ? 'Clear search' : 'Explore Rehearsal'}
            </button>
          </div>
        )}
        {c.more && mode === 'live' && (
          <button
            className="button load-more"
            disabled={!!c.busy}
            onClick={() => void c.loadMore()}
          >
            Load more agreements
          </button>
        )}
        <div className="table-footer">
          <ShieldCheck size={14} />
          <span>
            {mode === 'live'
              ? 'Manifest hashes verified in your browser against displayed terms.'
              : 'Sample agreements are stored only in this browser.'}
          </span>
          <span>{all.length} agreements</span>
        </div>
      </section>
      <div className="under-table">
        <span>
          <ShieldCheck size={15} />
          Your wallet stays yours. Approve only the terms you understand.
        </span>
      </div>
    </>
  );
}
function AgreementRow({ agreement: a, onSelect }: { agreement: Agreement; onSelect: () => void }) {
  return (
    <button className="agreement-row" onClick={onSelect}>
      <div className="agreement-name">
        <span className={`document-icon ${a.executed ? 'completed' : ''}`}>
          {a.executed ? <CheckCheck size={20} /> : <FileText size={20} />}
        </span>
        <span>
          <strong>{a.title}</strong>
          <small>
            BG-{a.id.padStart(3, '0')}
            <i />
            {a.project}
            <i />v{a.version}
          </small>
        </span>
      </div>
      <div className="commitment">
        <strong>
          {formatGnot(a.amount)} <span>GNOT</span>
        </strong>
        <small>+ {a.role} access</small>
      </div>
      <div className="row-participants">
        <div className="avatar-stack">
          {participants(a).map((p) => (
            <Avatar key={p} address={p} small />
          ))}
        </div>
        <small>{a.approvals.length} of 3 approved</small>
      </div>
      <div>
        <Status agreement={a} />
        <small className="row-date">
          {a.executed
            ? 'Completed'
            : `Expires ${new Date(a.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`}
        </small>
      </div>
      <ChevronRight className="row-chevron" size={17} />
    </button>
  );
}
