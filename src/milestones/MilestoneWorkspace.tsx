import { selectedNetwork, isMainnet } from '../networks';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Boxes,
  CheckCircle2,
  CircleDollarSign,
  ClipboardCheck,
  ExternalLink,
  GitPullRequest,
  Layers3,
  Plus,
  RotateCw,
  Wallet,
} from 'lucide-react';
import { connectWallet, query, rpc, transact, type Call } from '../client';
import { formatGnot, parseGnot, shortAddress, validAddress, type NetworkConfig } from '../domain';
import { Logo } from '../components/Logo';
import { Modal } from '../components/ui';
import { fetchEvidence, type GitHubEvidence } from './github';
import { IssuePicker } from './IssuePicker';
import {
  MILESTONE_REALM,
  THREADS_REALM,
  projectFrom,
  stage,
  verifyMilestone,
  type Milestone,
  type Project,
} from './model';
import './milestones.css';

type Item = { milestone: Milestone; project: Project };
type View = 'All work' | 'My actions' | 'In review' | 'Settled';
const filters: View[] = ['All work', 'My actions', 'In review', 'Settled'];
const testnet = selectedNetwork.web;
const realmLink = (realm: string) => testnet + '/' + realm.replace('gno.land/', '');
const date = (value: number) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(value);
const bytes = (value: string) => new TextEncoder().encode(value).length;
const content = (form: FormData, key: string) => String(form.get(key) ?? '').trim();
const idFromHash = () => Number(location.hash.match(/^#\/milestones\/([1-9]\d{0,14})$/)?.[1] ?? 0);

function observeEvidence(repo: string, pr: number) {
  return `https://github.com/${repo}/pull/${pr}`;
}

function actionsFor({ milestone: m, project }: Item, actor: string, now: number) {
  const label = stage(m, now);
  return {
    fund: actor === m.Sponsor && label === 'Awaiting deposit',
    accept: actor === m.Contributor && label === 'Awaiting contributor',
    submit:
      actor === m.Contributor &&
      m.Accepted &&
      now < m.SubmitBy &&
      ['In progress', 'In review', 'Changes requested'].includes(label),
    review: actor === project.Reviewer && label === 'In review' && now < m.ReviewBy,
    settle: Boolean(actor) && label === 'Ready to settle',
    refund: actor === m.Sponsor && label === 'Refundable',
    cancel:
      Boolean(actor) &&
      (actor === m.Sponsor || (actor === m.Contributor && m.Accepted)) &&
      !['Settled', 'Closed', 'Refundable', 'Refunded'].includes(label),
  };
}

export default function MilestoneWorkspace({ config }: { config: NetworkConfig }) {
  const local =
    location.hostname === '127.0.0.1' &&
    new URLSearchParams(location.search).get('chain') === 'dev';
  const chain = useRef<NetworkConfig>(
    local
      ? { ...config, chainId: 'dev', rpc: 'http://127.0.0.1:26662', realm: MILESTONE_REALM }
      : { ...config, realm: MILESTONE_REALM },
  );
  const [items, setItems] = useState<Item[]>([]);
  const [projects, setProjects] = useState<Record<string, Project>>({});
  const [selected, setSelected] = useState<Item>();
  const [selectedId, setSelectedId] = useState(idFromHash);
  const [actor, setActor] = useState('');
  const [availability, setAvailability] = useState<'checking' | 'active' | 'pending' | 'offline'>(
    'checking',
  );
  const [view, setView] = useState<View>('All work');
  const [search, setSearch] = useState('');
  const [more, setMore] = useState(false);
  const [modal, setModal] = useState<'create' | 'submit' | 'review' | 'confirm'>();
  const [imported, setImported] = useState<GitHubEvidence>();
  const [issueUrl, setIssueUrl] = useState('');
  const [confirmation, setConfirmation] = useState<{ title: string; detail: string; call: Call }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [now, setNow] = useState(Date.now);
  const pending = useRef(false);
  const generation = useRef(0);

  const read = useCallback(
    async (method: string) =>
      JSON.parse(await query(chain.current, `${MILESTONE_REALM}.${method}`)),
    [],
  );
  const hydrate = useCallback(
    async (raw: unknown, known: Record<string, Project>) => {
      const id = (raw as Milestone)?.Project;
      if (!Number.isSafeInteger(id) || id < 1) throw new Error('Invalid project ID.');
      const project = known[id] ?? projectFrom(await read(`ProjectJSON(${id})`));
      return { milestone: await verifyMilestone(raw, project, chain.current.chainId), project };
    },
    [read],
  );

  const refresh = useCallback(
    async (id: number) => {
      const request = ++generation.current;
      try {
        const status = await rpc(chain.current, 'status', {});
        if (status.node_info?.network !== chain.current.chainId)
          throw new Error('The RPC returned a different network.');
        const [raw, p] = await Promise.all([read('ListJSON(0)'), read('ProjectsJSON()')]);
        if (
          !Array.isArray(raw) ||
          raw.length > 20 ||
          !p ||
          typeof p !== 'object' ||
          Array.isArray(p)
        )
          throw new Error('Unexpected milestone index.');
        const known = Object.fromEntries(
          Object.entries(p).map(([key, value]) => [key, projectFrom(value)]),
        );
        const loaded = await Promise.all(raw.map((value) => hydrate(value, known)));
        const detail = id
          ? (loaded.find((item) => item.milestone.ID === id) ??
            (await hydrate(await read(`GetJSON(${id})`), known)))
          : undefined;
        if (generation.current !== request) return;
        setItems(loaded);
        setProjects(known);
        setSelected(detail);
        setMore(raw.length === 20);
        setAvailability('active');
        setError('');
      } catch (e) {
        if (generation.current !== request) return;
        const message = e instanceof Error ? e.message : 'Could not read the selected network.';
        setAvailability(
          /package not found|invalid package path|not available/i.test(message)
            ? 'pending'
            : 'offline',
        );
        setError(
          /package not found|invalid package path|not available/i.test(message)
            ? ''
            : 'Could not verify the latest on-chain state. Refresh before signing.',
        );
      }
    },
    [hydrate, read],
  );

  useEffect(() => {
    const update = () => setSelectedId(idFromHash());
    window.addEventListener('hashchange', update);
    const ticker = window.setInterval(() => setNow(Date.now()), 15000);
    return () => {
      window.removeEventListener('hashchange', update);
      window.clearInterval(ticker);
    };
  }, []);
  useEffect(() => {
    void refresh(selectedId);
    return () => {
      generation.current++;
    };
  }, [refresh, selectedId]);

  async function run(work: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message.slice(0, 350) : 'Could not complete this action.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function sign(call: Call) {
    if (availability !== 'active')
      throw new Error('The milestone realm must be active before signing.');
    if (!actor) throw new Error('Connect a wallet on the selected network first.');
    const hash = await transact(chain.current, actor, [call]);
    setNotice(
      hash
        ? `Transaction submitted · ${hash}`
        : 'Transaction submitted. Refresh to check the confirmed state.',
    );
    setModal(undefined);
    await refresh(selectedId);
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await run(async () => {
      if (!imported) throw new Error('Import a public GitHub issue first.');
      const projectId = content(form, 'project');
      const project = projects[projectId];
      const title = content(form, 'title');
      const deliverable = content(form, 'deliverable');
      const contributor = content(form, 'contributor');
      const deadlines = ['accept', 'submit', 'review', 'settle'].map((key) =>
        Date.parse(content(form, key)),
      );
      if (!project || project.RepositoryID !== imported.repositoryID)
        throw new Error('Choose a project for this repository.');
      if (!validAddress(contributor) || contributor === actor || contributor === project.Reviewer)
        throw new Error(
          'Enter a valid contributor address separate from the sponsor and reviewer.',
        );
      if (!title || bytes(title) > 100 || !deliverable || bytes(deliverable) > 800)
        throw new Error('Keep the title within 100 bytes and the deliverable within 800 bytes.');
      if (
        !deadlines.every(
          (value, index) =>
            Number.isSafeInteger(value) && value > (deadlines[index - 1] ?? Date.now()),
        ) ||
        deadlines[3] > Date.now() + 30 * 86400000
      )
        throw new Error('Set four increasing deadlines within the next 30 days.');
      await sign({
        path: MILESTONE_REALM,
        func: 'Create',
        args: [
          projectId,
          String(imported.number),
          title,
          deliverable,
          contributor,
          parseGnot(content(form, 'amount')).toString(),
          ...deadlines.map(String),
        ],
      });
    });
  }

  function close() {
    if (!busy) {
      setModal(undefined);
      setImported(undefined);
      setError('');
    }
  }
  function open(next: typeof modal) {
    setError('');
    setImported(undefined);
    setIssueUrl('');
    setModal(next);
  }
  function importIssue(url: string) {
    setIssueUrl(url);
    void run(async () => setImported(await fetchEvidence(url, 'issues')));
  }
  function choose(id: number) {
    location.hash = id ? `/milestones/${id}` : '/milestones';
  }
  function confirm(title: string, detail: string, func: string, args: string[], send?: string) {
    setConfirmation({ title, detail, call: { path: MILESTONE_REALM, func, args, send } });
    open('confirm');
  }

  const visible = items.filter((item) => {
    const keywords =
      `${item.project.Repository} ${item.milestone.Title} #${item.milestone.Issue}`.toLowerCase();
    if (!keywords.includes(search.trim().toLowerCase())) return false;
    if (view === 'My actions')
      return Object.entries(actionsFor(item, actor, now)).some(
        ([action, available]) =>
          available &&
          action !== 'cancel' &&
          (action !== 'submit' || item.milestone.Review !== 'pending'),
      );
    const state = stage(item.milestone, now);
    return (
      view === 'All work' ||
      (view === 'In review' && state === 'In review') ||
      (view === 'Settled' && state === 'Settled')
    );
  });
  const featured = items.reduce(
    (sum, { milestone: m }) =>
      m.Funded && !m.Receipt && !m.Refunded ? sum + BigInt(m.Amount) : sum,
    0n,
  );
  const example = selected?.milestone.ID === selectedId ? selected : undefined;
  const m = example?.milestone;
  const p = example?.project;
  const ops = example ? actionsFor(example, actor, now) : undefined;
  const signedArgs = m ? [String(m.ID), m.Digest] : [];

  return (
    <div className="milestone-app">
      <a
        className="skip-link"
        href="#milestone-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('milestone-content')?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="milestone-header">
        <a href="#/" aria-label="Bagley home">
          <Logo size={34} />
        </a>
        <nav aria-label="Workspace">
          <a href="#/milestones" aria-current="page">
            Contributor work
          </a>
          <a href="#/agreements">Agreements</a>
        </nav>
        <div className="milestone-header-right">
          <span className="network-tag">
            {local ? 'Local review chain' : selectedNetwork.label}
          </span>
          <button
            className="mile-button outline"
            disabled={busy || availability !== 'active'}
            onClick={() => void run(async () => setActor(await connectWallet(chain.current)))}
          >
            <Wallet size={16} />
            {actor ? shortAddress(actor) : 'Connect wallet'}
          </button>
        </div>
      </header>
      <main id="milestone-content" className="milestone-main" tabIndex={-1}>
        <div className="milestone-intro">
          <div>
            <span className="mile-kicker">Bagley workspace</span>
            <h1>Contributor work</h1>
            <p>Fund GitHub issues, review contributions, and settle with a public receipt.</p>
          </div>
          <button
            className="mile-button primary"
            disabled={busy || !actor || availability !== 'active'}
            onClick={() => open('create')}
          >
            <Plus size={18} /> New milestone
          </button>
        </div>
        {notice && (
          <p className="mile-message" role="status">
            {notice}
          </p>
        )}
        {!modal && error && (
          <p className="mile-message error" role="alert">
            {error}
          </p>
        )}
        {availability !== 'active' && (
          <aside className="mile-message" role="status">
            <div>
              <strong>
                {availability === 'pending'
                  ? 'Awaiting package activation'
                  : availability === 'checking'
                    ? 'Checking package activation'
                    : 'Public reads are unavailable'}
              </strong>
              <p>
                {availability === 'pending'
                  ? 'This network requires package activation before wallet actions. Existing Onyx evidence remains available separately.'
                  : 'Wallet actions are available after the realm is verified.'}
              </p>
            </div>
            <a href="?network=onyx#/work/tasks/7" target="_blank" rel="noreferrer">
              Inspect verified Onyx evidence <ExternalLink size={14} />
            </a>
          </aside>
        )}
        {m && p && ops ? (
          <section className="mile-detail">
            <button className="mile-button outline" onClick={() => choose(0)}>
              All milestones
            </button>
            <div className="mile-detail-head">
              <div>
                <span className="mile-kicker">
                  {p.Repository} · Issue #{m.Issue}
                </span>
                <h2>{m.Title}</h2>
              </div>
              <span className="mile-state">{stage(m, now)}</span>
            </div>
            <div className="mile-detail-grid">
              <div>
                <article className="mile-panel">
                  <h3>Deliverable</h3>
                  <p className="mile-deliverable">{m.Deliverable}</p>
                  <a
                    href={`https://github.com/${p.Repository}/issues/${m.Issue}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open source issue <ExternalLink size={14} />
                  </a>
                </article>
                <article className="mile-panel">
                  <h3>Contribution evidence</h3>
                  {m.PR ? (
                    <>
                      <a
                        href={observeEvidence(p.Repository, m.PR)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <GitPullRequest size={16} /> Pull request #{m.PR} <ExternalLink size={14} />
                      </a>
                      <p>Submitted revision {m.Revision}</p>
                      <code>{m.Commit}</code>
                      {m.ReviewNote && <p>{m.ReviewNote}</p>}
                    </>
                  ) : (
                    <p>The contributor can attach a public pull request after accepting.</p>
                  )}
                </article>
                {m.Receipt > 0 && (
                  <article className="mile-panel">
                    <h3>Settlement receipt</h3>
                    <p>
                      {formatGnot(m.Amount)} GNOT paid to {shortAddress(m.Contributor)}. Gno Threads
                      receipt #{m.Receipt}, {local ? 'local' : selectedNetwork.label} block{' '}
                      {m.ReceiptHeight.toLocaleString()}.
                    </p>
                    {!local && (
                      <p>
                        <a className="mile-button outline" href={`#/passport/${m.ID}`}>
                          Inspect Settlement Passport <ClipboardCheck size={16} />
                        </a>
                      </p>
                    )}
                    {!local && (
                      <a
                        href={realmLink(THREADS_REALM) + ':thread/' + m.Receipt}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open external receipt <ExternalLink size={14} />
                      </a>
                    )}
                  </article>
                )}
              </div>
              <div>
                <article className="mile-panel mile-fund">
                  <span className="mile-kicker">Milestone funding</span>
                  <strong>
                    {formatGnot(m.Amount)} <small>GNOT</small>
                  </strong>
                  <p>
                    Sponsor {shortAddress(m.Sponsor)}
                    <br />
                    Contributor {shortAddress(m.Contributor)}
                    <br />
                    Reviewer {shortAddress(p.Reviewer)}
                  </p>
                  <div className="mile-actions">
                    {ops.fund && (
                      <button
                        className="mile-button primary"
                        onClick={() =>
                          confirm(
                            'Reserve the deposit',
                            `Reserve ${formatGnot(m.Amount)} ${isMainnet ? 'mainnet' : 'testnet'} GNOT for this milestone.`,
                            'Fund',
                            signedArgs,
                            m.Amount + 'ugnot',
                          )
                        }
                      >
                        Reserve deposit
                      </button>
                    )}
                    {ops.accept && (
                      <button
                        className="mile-button primary"
                        onClick={() =>
                          confirm(
                            'Accept this funded milestone',
                            'Confirm the deliverable, amount, deadlines, and cancellation terms below.',
                            'Accept',
                            signedArgs,
                          )
                        }
                      >
                        Accept terms
                      </button>
                    )}
                    {ops.submit && (
                      <button className="mile-button primary" onClick={() => open('submit')}>
                        Submit pull request
                      </button>
                    )}
                    {ops.review && (
                      <button className="mile-button primary" onClick={() => open('review')}>
                        Review contribution
                      </button>
                    )}
                    {ops.settle && (
                      <button
                        className="mile-button primary"
                        onClick={() =>
                          confirm(
                            'Settle contribution',
                            `Pay ${formatGnot(m.Amount)} ${isMainnet ? 'mainnet' : 'testnet'} GNOT to ${m.Contributor} and publish the exact commit to Gno Threads.`,
                            'Settle',
                            [...signedArgs, m.Evidence],
                          )
                        }
                      >
                        Settle and publish
                      </button>
                    )}
                    {ops.refund && (
                      <button
                        className="mile-button outline"
                        onClick={() =>
                          confirm(
                            'Withdraw deposit',
                            'Return the reserved deposit to the sponsor.',
                            'Refund',
                            signedArgs,
                          )
                        }
                      >
                        Withdraw deposit
                      </button>
                    )}
                    {ops.cancel && (
                      <button
                        className="mile-button outline"
                        onClick={() => {
                          const approved =
                            actor === m.Sponsor ? m.SponsorCancel : m.ContributorCancel;
                          confirm(
                            approved ? 'Withdraw cancellation request' : 'Request cancellation',
                            m.Accepted
                              ? 'After acceptance both parties must consent to cancel.'
                              : 'The sponsor can cancel before the contributor accepts.',
                            'Cancel',
                            [...signedArgs, String(!approved)],
                          );
                        }}
                      >
                        {(actor === m.Sponsor ? m.SponsorCancel : m.ContributorCancel)
                          ? 'Withdraw cancellation request'
                          : 'Cancel milestone'}
                      </button>
                    )}
                  </div>
                  {m.Accepted && (m.SponsorCancel || m.ContributorCancel) && (
                    <p>
                      Cancellation consent · {Number(m.SponsorCancel) + Number(m.ContributorCancel)}{' '}
                      of 2
                    </p>
                  )}
                </article>
                <article className="mile-panel">
                  <h3>Deadlines</h3>
                  <dl>
                    {(
                      [
                        ['Accept', m.AcceptBy],
                        ['Submit', m.SubmitBy],
                        ['Review', m.ReviewBy],
                        ['Settle', m.SettleBy],
                      ] as const
                    ).map(([title, value]) => (
                      <div key={title}>
                        <dt>{title}</dt>
                        <dd>{date(value)}</dd>
                      </div>
                    ))}
                  </dl>
                  <p>
                    Unaccepted or incomplete work becomes refundable after its deadline. Approved
                    work can settle until the settlement deadline.
                  </p>
                </article>
              </div>
            </div>
          </section>
        ) : (
          <>
            <section className="mile-stats" aria-label="Loaded milestone totals">
              <div>
                <CircleDollarSign size={23} />
                <strong>
                  {formatGnot(featured)} <small>GNOT</small>
                </strong>
                <span>Reserved in loaded milestones</span>
              </div>
              <div>
                <ClipboardCheck size={23} />
                <strong>
                  {items.filter(({ milestone }) => stage(milestone, now) === 'In review').length}
                </strong>
                <span>Contributions awaiting review</span>
              </div>
              <div>
                <CheckCircle2 size={23} />
                <strong>{items.filter(({ milestone }) => milestone.Receipt > 0).length}</strong>
                <span>Completed settlements</span>
              </div>
            </section>
            <section className="mile-queue">
              <div className="mile-queue-top">
                <h2>Milestones</h2>
                <button
                  className="mile-button outline"
                  disabled={busy}
                  onClick={() => void run(() => refresh(selectedId))}
                >
                  <RotateCw size={15} /> Refresh
                </button>
              </div>
              <div className="mile-list-controls">
                <div className="mile-filters" aria-label="Filter milestones">
                  {filters.map((filter) => (
                    <button
                      key={filter}
                      aria-pressed={view === filter}
                      onClick={() => setView(filter)}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
                <input
                  className="mile-search"
                  type="search"
                  aria-label="Search milestones"
                  placeholder="Search title, repo, or issue"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              {visible.length ? (
                <ul className="mile-list">
                  {visible.map((item) => (
                    <li key={item.milestone.ID}>
                      <button onClick={() => choose(item.milestone.ID)}>
                        <span>
                          <strong>{item.milestone.Title}</strong>
                          <small>
                            {item.project.Repository} · Issue #{item.milestone.Issue}
                          </small>
                        </span>
                        <span className="mile-state">{stage(item.milestone, now)}</span>
                        <b>{formatGnot(item.milestone.Amount)} GNOT</b>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mile-empty">
                  <Layers3 size={26} />
                  <h3>
                    {view === 'My actions' && !actor
                      ? 'Connect a wallet to see your actions'
                      : 'No milestones in this view'}
                  </h3>
                  <p>
                    {availability === 'pending'
                      ? 'The queue will open when the package is activated.'
                      : 'Create a milestone from a public GitHub issue or try another filter.'}
                  </p>
                </div>
              )}
              {more && (
                <button
                  className="mile-button outline"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      const rows = await read(`ListJSON(${items.at(-1)?.milestone.ID ?? 0})`);
                      if (!Array.isArray(rows) || rows.length > 20)
                        throw new Error('Invalid milestone page.');
                      setItems([
                        ...items,
                        ...(await Promise.all(rows.map((row) => hydrate(row, projects)))),
                      ]);
                      setMore(rows.length === 20);
                    })
                  }
                >
                  Load earlier milestones
                </button>
              )}
            </section>
          </>
        )}
        <footer className="mile-footer">
          <span>
            <Boxes size={16} /> Payout and Gno Threads publication share one transaction.
          </span>
          <a href={realmLink(THREADS_REALM)} target="_blank" rel="noreferrer">
            External Threads realm <ExternalLink size={14} />
          </a>
        </footer>
      </main>
      {modal === 'create' && (
        <Modal title="New milestone" error={error} onClose={close}>
          {!imported && (
            <IssuePicker
              repositories={[
                ...new Set(['gnolang/gno', ...Object.values(projects).map((p) => p.Repository)]),
              ]}
              initialRepository={
                Object.values(projects).find((p) => p.Reviewer === actor)?.Repository ??
                'gnolang/gno'
              }
              busy={busy}
              onChoose={importIssue}
            />
          )}
          <form className="mile-form" onSubmit={create}>
            <label>
              Public GitHub issue URL
              <input
                type="url"
                name="issue"
                required
                placeholder="https://github.com/owner/repo/issues/123"
                value={issueUrl}
                disabled={busy}
                onChange={(event) => {
                  setIssueUrl(event.target.value);
                  setImported(undefined);
                }}
              />
            </label>
            <button
              className="mile-button outline"
              type="button"
              disabled={busy}
              onClick={() => importIssue(issueUrl)}
            >
              Import issue
            </button>
            {imported && (
              <div className="mile-evidence">
                <strong>{imported.title}</strong>
                <span>
                  {imported.repository} · #{imported.number} · {imported.state}
                </span>
              </div>
            )}
            {imported && (
              <>
                <label>
                  Project and reviewer
                  <select name="project" required defaultValue="">
                    <option value="" disabled>
                      Select a project
                    </option>
                    {Object.entries(projects)
                      .filter(([, project]) => project.RepositoryID === imported.repositoryID)
                      .map(([id, project]) => (
                        <option key={id} value={id}>
                          Project {id} · {shortAddress(project.Reviewer)}
                        </option>
                      ))}
                  </select>
                </label>
                <button
                  className="mile-button outline"
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      await transact(chain.current, actor, [
                        {
                          path: MILESTONE_REALM,
                          func: 'RegisterProject',
                          args: [imported.repositoryID, imported.repository],
                        },
                      ]);
                      await refresh(selectedId);
                      setNotice(
                        'Project registration submitted. The connected wallet is its reviewer.',
                      );
                    })
                  }
                >
                  Create a project space with my wallet as reviewer
                </button>
                <p>
                  Each space has its own nominated reviewer. Registration does not verify repository
                  ownership.
                </p>
                <label>
                  Milestone title
                  <input
                    name="title"
                    key={imported.number}
                    defaultValue={imported.title.slice(0, 100)}
                    maxLength={100}
                    required
                  />
                </label>
                <label>
                  Deliverable
                  <textarea name="deliverable" required maxLength={800} rows={3} />
                </label>
                <label>
                  Contributor wallet
                  <input name="contributor" placeholder="g1…" required />
                </label>
                <label>
                  {isMainnet ? 'Mainnet GNOT' : 'Testnet GNOT'}
                  <input name="amount" inputMode="decimal" required />
                </label>
                <div className="mile-form-dates">
                  {['accept', 'submit', 'review', 'settle'].map((name) => (
                    <label key={name}>
                      {name[0].toUpperCase() + name.slice(1)} by
                      <input name={name} type="datetime-local" required />
                    </label>
                  ))}
                </div>
                <button className="mile-button primary" disabled={busy}>
                  Create milestone
                </button>
              </>
            )}
          </form>
        </Modal>
      )}
      {modal === 'submit' && m && p && (
        <Modal title="Submit contribution evidence" error={error} onClose={close}>
          <form
            className="mile-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!imported) return;
              void run(() =>
                sign({
                  path: MILESTONE_REALM,
                  func: 'Submit',
                  args: [...signedArgs, String(imported.number), imported.commit!],
                }),
              );
            }}
          >
            <label>
              Public pull request
              <input
                type="url"
                name="pr"
                required
                placeholder="https://github.com/owner/repo/pull/123"
                onChange={() => setImported(undefined)}
              />
            </label>
            <button
              className="mile-button outline"
              type="button"
              disabled={busy}
              onClick={(event) => {
                const form = new FormData(event.currentTarget.form!);
                void run(async () => {
                  const result = await fetchEvidence(content(form, 'pr'), 'pull', true);
                  if (result.repositoryID !== p.RepositoryID)
                    throw new Error('The pull request must target this project repository.');
                  setImported(result);
                });
              }}
            >
              Inspect pull request
            </button>
            {imported && (
              <div className="mile-evidence">
                <strong>{imported.title}</strong>
                <span>
                  {imported.author} · {imported.state}
                </span>
                <code>{imported.commit}</code>
              </div>
            )}
            <button className="mile-button primary" disabled={busy || !imported}>
              Sign evidence snapshot
            </button>
          </form>
        </Modal>
      )}
      {modal === 'review' && m && p && (
        <Modal title="Review the submitted revision" error={error} onClose={close}>
          <form
            className="mile-form"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const accept =
                (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'accept';
              void run(async () => {
                if (accept) {
                  const fresh = await fetchEvidence(
                    observeEvidence(p.Repository, m.PR),
                    'pull',
                    true,
                  );
                  if (fresh.repositoryID !== p.RepositoryID || fresh.commit !== m.Commit)
                    throw new Error(
                      'The PR head changed. Ask the contributor to submit the new revision.',
                    );
                }
                const note = content(form, 'note');
                if ((!accept && !note) || bytes(note) > 400)
                  throw new Error('A change request needs a note within 400 bytes.');
                await sign({
                  path: MILESTONE_REALM,
                  func: 'Review',
                  args: [...signedArgs, m.Evidence, String(accept), note],
                });
              });
            }}
          >
            <a
              href={`https://github.com/${p.Repository}/commit/${m.Commit}`}
              target="_blank"
              rel="noreferrer"
            >
              Inspect commit <ExternalLink size={14} />
            </a>
            <code>{m.Commit}</code>
            <p>
              Acceptance is your attestation that this revision meets the deliverable. The chain
              records your decision.
            </p>
            <label>
              Review note
              <textarea name="note" maxLength={400} />
            </label>
            <div className="mile-actions">
              <button className="mile-button outline" value="changes" disabled={busy}>
                Request changes
              </button>
              <button className="mile-button primary" value="accept" disabled={busy}>
                Accept evidence
              </button>
            </div>
          </form>
        </Modal>
      )}
      {modal === 'confirm' && confirmation && m && (
        <Modal title={confirmation.title} error={error} onClose={close}>
          <div className="mile-form">
            <p>{confirmation.detail}</p>
            <strong>
              {m.Title} · {formatGnot(m.Amount)} GNOT
            </strong>
            <p>{m.Deliverable}</p>
            <p>
              Acceptance by {date(m.AcceptBy)}. Work due {date(m.SubmitBy)}. Review by{' '}
              {date(m.ReviewBy)}. Settlement by {date(m.SettleBy)}.
            </p>
            <code>{m.Digest}</code>
            <button
              className="mile-button primary"
              disabled={busy}
              onClick={() => void run(() => sign(confirmation.call))}
            >
              Continue in wallet
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
