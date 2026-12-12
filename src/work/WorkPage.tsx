import { NetworkSelector } from '../components/NetworkSelector';
import { selectedNetwork, isMainnet } from '../networks';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  Coins,
  GitPullRequest,
  FileCheck2,
  Layers3,
  Plus,
  RotateCw,
  Scale,
  Search,
  ShieldCheck,
  Star,
  Users,
  Wallet,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { WorkForms, type ModalKind } from './WorkForms';
import { connectWallet, transact } from '../client';
import { formatGnot, parseGnot, shortAddress, validAddress } from '../domain';
import { fetchEvidence, type GitHubEvidence } from '../milestones/github';
import {
  network,
  read,
  checkNetwork,
  project as readProject,
  task as readTask,
  profile as readProfile,
} from './client';
import {
  WORK_REALM,
  expired,
  myActions,
  refundable,
  verifyProject,
  verifyTask,
  type WorkProject,
  type WorkTask,
  type WorkProfile,
} from './model';
import { WorkReceipt } from './WorkReceipt';
import { ArchivedSettlements } from './ArchivedSettlements';
import { Contributors } from './Contributors';
import './work.css';
type Route = {
  kind: 'home' | 'project' | 'task' | 'profile' | 'verify';
  id?: number;
  address?: string;
};
function route(): Route {
  const h = location.hash;
  if (h === '#/work/verify') return { kind: 'verify' };
  let m = h.match(/^#\/work\/(projects|tasks)\/([1-9]\d{0,14})$/);
  if (m) return { kind: m[1] === 'projects' ? 'project' : 'task', id: Number(m[2]) };
  m = h.match(/^#\/work\/people\/(g1[a-z0-9]{38})$/);
  return m ? { kind: 'profile', address: m[1] } : { kind: 'home' };
}
const date = (n: number) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(n);
const field = (f: FormData, key: string) => String(f.get(key) ?? '').trim();
const link = (kind: string, id: string | number) => `#/work/${kind}/${id}`;
const stateNames: Record<WorkTask['State'], string> = {
  open: 'Open for backing',
  assigned: 'In progress',
  submitted: 'In review',
  changes: 'Changes requested',
  approved: 'Ready to settle',
  disputed: 'In arbitration',
  resolved: 'Resolution ready',
  settled: 'Settled',
  cancelled: 'Closed',
};
export default function WorkPage() {
  const [page, setPage] = useState(route),
    [projects, setProjects] = useState<WorkProject[]>([]),
    [tasks, setTasks] = useState<WorkTask[]>([]),
    [selected, setSelected] = useState<WorkTask>(),
    [selectedProject, setSelectedProject] = useState<WorkProject>(),
    [profile, setProfile] = useState<WorkProfile>();
  const [actor, setActor] = useState(''),
    [tab, setTab] = useState<'all' | 'actions' | 'settled'>('all'),
    [search, setSearch] = useState(''),
    [modal, setModal] = useState<ModalKind>(),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [active, setActive] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [more, setMore] = useState(false),
    [github, setGithub] = useState<GitHubEvidence>(),
    [imported, setImported] = useState<GitHubEvidence>(),
    [issueUrl, setIssueUrl] = useState('');
  const [confirmation, setConfirmation] = useState<{
      fn: string;
      args: string[];
      title: string;
      detail: string;
    }>(),
    [accounting, setAccounting] = useState<{
      Deposited: string;
      Paid: string;
      Refunded: string;
      Liability: string;
    }>();
  const pending = useRef(false),
    generation = useRef(0);
  const load = useCallback(async (current: Route = route(), before = 0) => {
    const request = ++generation.current;
    setLoading(true);
    try {
      await checkNetwork();
      const [pRaw, tRaw, aRaw] = await Promise.all([
        read('ProjectsJSON(0)'),
        read(`ListJSON(${before})`),
        read('AccountingJSON()'),
      ]);
      if (!Array.isArray(pRaw) || pRaw.length > 20 || !Array.isArray(tRaw) || tRaw.length > 20)
        throw Error('Invalid workspace index.');
      const ps = await Promise.all(pRaw.map((p) => verifyProject(p)));
      const known = new Map(ps.map((p) => [p.ID, p]));
      const getProject = async (id: number) => {
        if (!Number.isSafeInteger(id) || id < 1) throw Error('Invalid project.');
        const p = known.get(id) ?? (await readProject(id));
        known.set(id, p);
        return p;
      };
      const ts = await Promise.all(
        tRaw.map(async (t) => verifyTask(t, await getProject(t.Project))),
      );
      let detail: WorkTask | undefined,
        p: WorkProject | undefined,
        who: WorkProfile | undefined,
        display = ts;
      if (current.kind === 'project') {
        p = await getProject(current.id!);
        const list = await read(`ProjectTasksJSON(${p.ID})`);
        if (!Array.isArray(list) || list.length > 20) throw Error('Invalid project ledger.');
        display = await Promise.all(list.map((t) => verifyTask(t, p!)));
      }
      if (current.kind === 'task') {
        const item = await readTask(
          current.id!,
          known.get(ts.find((t) => t.ID === current.id)?.Project ?? 0),
        );
        detail = item.task;
        p = item.project;
        known.set(p.ID, p);
      }
      if (current.kind === 'profile') {
        who = await readProfile(current.address!);
        display = (await Promise.all(who.Recent.map((id) => readTask(id)))).map((item) => {
          known.set(item.project.ID, item.project);
          return item.task;
        });
      }
      if (request !== generation.current) return;
      for (const key of ['Deposited', 'Paid', 'Refunded', 'Liability'])
        if (typeof aRaw?.[key] !== 'string' || !/^(0|[1-9]\d{0,15})$/.test(aRaw[key]))
          throw Error('Invalid escrow accounting.');
      if (
        BigInt(aRaw.Deposited) !==
        BigInt(aRaw.Paid) + BigInt(aRaw.Refunded) + BigInt(aRaw.Liability)
      )
        throw Error('Escrow totals do not reconcile.');
      setProjects((previous) =>
        before
          ? [...previous.filter((p) => !known.has(p.ID)), ...known.values()]
          : [...known.values()],
      );
      setTasks((previous) =>
        before
          ? [...previous.filter((t) => !display.some((d) => d.ID === t.ID)), ...display]
          : display,
      );
      setSelected(detail);
      setSelectedProject(p);
      setProfile(who);
      setAccounting(aRaw);
      setMore(current.kind === 'home' && ts.length === 20);
      setActive(true);
      setError('');
    } catch (e) {
      if (request !== generation.current) return;
      setActive(false);
      setAccounting(undefined);
      setProjects([]);
      setTasks([]);
      setSelected(undefined);
      setSelectedProject(undefined);
      setProfile(undefined);
      setMore(false);
      setError(e instanceof Error ? e.message : 'Could not read the selected network.');
    } finally {
      if (request === generation.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    const update = () => {
      setPage(route());
      setGithub(undefined);
    };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  useEffect(() => {
    setActive(false);
    setSearch('');
    setTab('all');
    setSelected(undefined);
    setSelectedProject(undefined);
    setProfile(undefined);
    setModal(undefined);
    void load(page);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !pending.current) void load(page);
    }, 60000);
    return () => {
      generation.current++;
      window.clearInterval(timer);
    };
  }, [page, load]);
  useEffect(() => {
    let cancelled = false;
    setGithub(undefined);
    if (selected?.PR && selectedProject)
      void fetchEvidence(
        `https://github.com/${selectedProject.Repository}/pull/${selected.PR}`,
        'pull',
        true,
      )
        .then((value) => {
          if (!cancelled) setGithub(value);
        })
        .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selected, selectedProject]);
  async function run(work: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not complete this action.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function sign(fn: string, args: (string | number | boolean)[], send?: string) {
    if (!active || !actor)
      throw Error('Connect a wallet on the selected network after the workspace is verified.');
    const hash = await transact(network, actor, [
      { path: WORK_REALM, func: fn, args: args.map(String), send },
    ]);
    setModal(undefined);
    setImported(undefined);
    setNotice(
      hash
        ? `Transaction submitted · ${hash}`
        : 'Transaction submitted. Check the confirmed state below.',
    );
    await load(page);
  }
  function open(kind: ModalKind) {
    setError('');
    setImported(undefined);
    setIssueUrl('');
    setModal(kind);
  }
  function confirm(fn: string, args: string[], title: string, detail: string) {
    setConfirmation({ fn, args, title, detail });
    open('confirm');
  }
  function chooseIssue(url: string) {
    setIssueUrl(url);
    void run(async () => {
      const value = await fetchEvidence(url, 'issues', true);
      if (value.repositoryID !== selectedProject?.RepositoryID)
        throw Error('Choose an issue from this project repository.');
      setImported(value);
    });
  }
  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await run(async () => {
      const f = (key: string) => field(form, key),
        t = selected,
        p = selectedProject,
        a = t ? [t.ID, t.Digest] : [];
      if (modal === 'project') {
        const repository = f('repository')
          .replace(/^https:\/\/github.com\//, '')
          .replace(/\/$/, '');
        if (
          !/^[a-z\d_.-]+\/[a-z\d_.-]+$/i.test(repository) ||
          repository.split('/').some((s) => s === '.' || s === '..')
        )
          throw Error('Use a public owner/repository name.');
        const response = await fetch(`https://api.github.com/repos/${repository}`, {
          redirect: 'error',
          signal: AbortSignal.timeout(12000),
          headers: { Accept: 'application/vnd.github+json' },
        });
        if (!response.ok) throw Error('Could not verify this public repository.');
        const repo = await response.json();
        if (
          !Number.isSafeInteger(repo.id) ||
          repo.full_name?.toLowerCase() !== repository.toLowerCase()
        )
          throw Error('Invalid repository identity.');
        const reviewers = f('reviewers')
            .split(',')
            .map((s) => s.trim()),
          arbiters = f('arbiters')
            .split(',')
            .map((s) => s.trim());
        if (!reviewers.every(validAddress) || !arbiters.every(validAddress))
          throw Error('Enter valid comma-separated reviewer and arbiter addresses.');
        await sign('CreateProject', [
          String(repo.id),
          repo.full_name,
          f('title'),
          reviewers.join(','),
          f('quorum'),
          arbiters.join(','),
          f('arbiterQuorum'),
          f('sessionCap') === '0' ? '0' : parseGnot(f('sessionCap')).toString(),
        ]);
      } else if (modal === 'milestone') {
        if (!p || !imported) throw Error('Import a project issue first.');
        const deadlines = ['workBy', 'reviewBy', 'resolveBy'].map((k) => Date.parse(f(k)));
        if (
          !deadlines.every(
            (n, i) => Number.isSafeInteger(n) && n > (deadlines[i - 1] ?? Date.now()),
          ) ||
          deadlines[2] > Date.now() + 90 * 86400000
        )
          throw Error('Use three increasing deadlines within 90 days.');
        await sign('CreateMilestone', [
          p.ID,
          imported.number,
          f('title'),
          f('deliverable'),
          parseGnot(f('target')).toString(),
          ...deadlines,
        ]);
      } else if (modal === 'profile') await sign('SetProfile', [f('name'), f('bio')]);
      else {
        if (!t || !p) throw Error('Open a milestone first.');
        if (modal === 'fund') {
          const amount = parseGnot(f('amount'));
          if (amount <= 0n || amount > BigInt(t.Target) - BigInt(t.Funded))
            throw Error('Choose an amount within the unfunded target.');
          await sign('Fund', [...a, amount.toString()], amount + 'ugnot');
        }
        if (modal === 'apply') await sign('Apply', [...a, f('pitch')]);
        if (modal === 'submit') {
          const evidence = await fetchEvidence(f('pull'), 'pull', true);
          if (evidence.repositoryID !== p.RepositoryID) throw Error('Use a PR in this repository.');
          await sign('Submit', [...a, evidence.number, evidence.commit!]);
        }
        if (modal === 'review') {
          if (f('decision') === 'accept') {
            const current = await fetchEvidence(
              `https://github.com/${p.Repository}/pull/${t.PR}`,
              'pull',
              true,
            );
            if (current.repositoryID !== p.RepositoryID || current.commit !== t.Commit)
              throw Error(
                'The PR head or repository identity changed. Request a new submission before approving.',
              );
          } else if (!f('note')) throw Error('Explain the requested changes.');
          await sign('Review', [...a, t.Evidence, f('decision') === 'accept', f('note')]);
        }
        if (modal === 'dispute') await sign('Dispute', [...a, f('reason')]);
        if (modal === 'resolve') {
          const bps = Number(f('bps'));
          if (!Number.isInteger(bps) || bps < 0 || bps > 10000)
            throw Error('Use a whole number from 0 to 10,000 basis points.');
          await sign('Resolve', [...a, bps, f('reason')]);
        }
        if (modal === 'rate') await sign('Rate', [...a, f('rating'), f('note')]);
      }
    });
  }
  const p = selectedProject,
    t = selected,
    canSign = active && !!actor && !busy;
  const policies = new Map(projects.map((p) => [p.ID, p]));
  const inbox = tasks.flatMap((t) => {
    const p = policies.get(t.Project);
    return p ? myActions(t, p, actor).map((label) => ({ t, label })) : [];
  });
  const display = tasks.filter((t) => {
    const p = policies.get(t.Project);
    return (
      `${t.Title} ${p?.Repository ?? ''}`.toLowerCase().includes(search.toLowerCase()) &&
      (tab === 'all' ||
        (tab === 'settled' && t.State === 'settled') ||
        (tab === 'actions' && p && myActions(t, p, actor).length > 0))
    );
  });
  return (
    <div className="work-app">
      <a className="skip-link" href="#work-main">
        Skip to workspace
      </a>
      <header className="work-header">
        <a href="#/" aria-label="Bagley home">
          <Logo size={32} />
        </a>
        <nav aria-label="Workspace">
          <a href="#/work" aria-current="page">
            Contribution workspace
          </a>
          <a href="#/work/verify">Verify passport</a>
          <a href="#/agreements">Agreements</a>
        </nav>
        <NetworkSelector />
        <button
          className="work-button"
          disabled={busy}
          onClick={() => void run(async () => setActor(await connectWallet(network)))}
        >
          <Wallet size={16} />
          {actor ? shortAddress(actor) : 'Connect Adena'}
        </button>
      </header>
      <main id="work-main" className="work-main" tabIndex={-1}>
        <div className="work-topline">
          <span>
            <i data-live={active} /> {selectedNetwork.label.toUpperCase()} ·{' '}
            {active
              ? 'LIVE CHAIN RECORDS'
              : loading
                ? 'CHECKING DEPLOYMENT'
                : 'LIVE CONNECTION UNAVAILABLE'}
          </span>
          <button className="work-text-button" disabled={loading} onClick={() => void load(page)}>
            <RotateCw size={14} /> {loading ? 'Refreshing…' : 'Refresh'} · updates every minute
          </button>
        </div>
        {error && (
          <div className="work-alert" role="alert">
            {error}
            {!active && (
              <span>
                {' '}
                Live actions are paused until public state can be verified.{' '}
                {isMainnet
                  ? 'Mainnet deployment and activation must be verified before signing.'
                  : 'Historical Onyx exports are available below; they do not enable signing.'}
              </span>
            )}
          </div>
        )}
        {!active && !loading && !isMainnet && <ArchivedSettlements />}
        {notice && (
          <div className="work-notice" role="status">
            {notice}
          </div>
        )}
        {page.kind !== 'home' && (
          <a className="work-back" href="#/work">
            <ArrowLeft size={14} /> All projects and milestones
          </a>
        )}
        <section className="work-intro">
          <div>
            <span className="work-eyebrow">
              {page.kind === 'profile'
                ? 'CONTRIBUTOR RECORD'
                : p
                  ? 'PROJECT SPACE'
                  : 'THE CONTRIBUTION WORKSPACE'}
            </span>
            <h1>
              {page.kind === 'profile'
                ? profile?.Name || 'A record of work.'
                : p
                  ? p.Title
                  : 'Back the work. Follow it through.'}
            </h1>
            <p>
              {page.kind === 'profile'
                ? profile?.Bio
                : p
                  ? `${p.Repository} · ${p.Quorum}-of-${p.Reviewers.length} review · ${p.ArbiterQuorum}-of-${p.Arbiters.length} arbitration`
                  : 'Shared funding, clear selection, exact-revision review and a settlement record that travels with the contributor.'}
            </p>
          </div>
          <div className="work-actions">
            {actor && (
              <>
                <a className="work-button subtle" href={link('people', actor)}>
                  <Users size={15} /> My profile
                </a>
                <button className="work-button subtle" onClick={() => open('profile')}>
                  Edit profile
                </button>
              </>
            )}
            {page.kind === 'home' && (
              <button
                className="work-button primary"
                disabled={!canSign}
                onClick={() => open('project')}
              >
                <Plus size={16} /> New project
              </button>
            )}
            {p?.Owner === actor && page.kind === 'project' && (
              <button
                className="work-button primary"
                disabled={!canSign}
                onClick={() => open('milestone')}
              >
                <Plus size={16} /> New milestone
              </button>
            )}
          </div>
        </section>
        {page.kind === 'home' && (
          <>
            <section className="work-stats" aria-label="Escrow accounting">
              {[
                ['Total backed', accounting?.Deposited],
                ['Paid to contributors', accounting?.Paid],
                ['Returned to backers', accounting?.Refunded],
                ['Held for milestones', accounting?.Liability],
              ].map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>
                    {value ? formatGnot(value) : '—'} <small>GNOT</small>
                  </strong>
                </div>
              ))}
            </section>
            <div className="work-section-heading">
              <h2>Project spaces</h2>
              <span>Latest {projects.length} · policies are fixed before funding</span>
            </div>
            <section className="work-projects">
              {projects.map((p) => (
                <a key={p.ID} href={link('projects', p.ID)} className="work-project-card">
                  <Layers3 size={22} />
                  <span>{p.Repository}</span>
                  <h3>{p.Title}</h3>
                  <p>
                    {p.Tasks.length} milestones · {p.Quorum}/{p.Reviewers.length} review quorum
                  </p>
                  <footer>
                    <span>
                      {p.ArbiterQuorum}/{p.Arbiters.length} arbitration quorum
                    </span>
                    <ArrowUpRight size={16} />
                  </footer>
                </a>
              ))}
              {tasks.some((t) => t.State === 'settled') && (
                <article className="work-proof-callout">
                  <span className="work-eyebrow">
                    <FileCheck2 size={16} /> THE SETTLEMENT PASSPORT
                  </span>
                  <h3>Proof that travels with the work.</h3>
                  <p>
                    Inspect the funded terms, the exact revision, the council decision and how the
                    money moved. Download the record and check it again without a wallet.
                  </p>
                  <div>
                    {tasks
                      .filter((t) => t.State === 'settled')
                      .slice(0, 2)
                      .map((t) => (
                        <a key={t.ID} href={link('tasks', t.ID)}>
                          Verify settlement #{t.ID} <ArrowUpRight size={14} />
                        </a>
                      ))}
                  </div>
                </article>
              )}
            </section>
          </>
        )}
        {page.kind === 'profile' && profile && (
          <section className="work-profile-summary">
            <div>
              <span>Wallet-owned profile</span>
              <code>{profile.Address}</code>
              <p>
                Name and bio are self-declared. Work and payment statistics come from this realm.
              </p>
            </div>
            <div>
              <strong>{profile.Contributions}</strong>
              <span>Paid contributions</span>
            </div>
            <div>
              <strong>{formatGnot(profile.Earned)}</strong>
              <span>GNOT earned</span>
            </div>
            <div>
              <strong>
                {profile.RatingCount ? (profile.RatingTotal / profile.RatingCount).toFixed(1) : '—'}{' '}
                <Star size={17} />
              </strong>
              <span>{profile.RatingCount} owner ratings</span>
            </div>
          </section>
        )}
        {p && page.kind === 'project' && (
          <details className="work-policy">
            <summary>
              <ShieldCheck size={17} /> Review, arbitration and funding policy
            </summary>
            <div className="work-policy-grid">
              <div>
                <h3>Review council · {p.Quorum} required</h3>
                {p.Reviewers.map((a) => (
                  <a key={a} href={link('people', a)}>
                    {a}
                  </a>
                ))}
              </div>
              <div>
                <h3>Arbitration council · {p.ArbiterQuorum} matching votes</h3>
                {p.Arbiters.map((a) => (
                  <a key={a} href={link('people', a)}>
                    {a}
                  </a>
                ))}
              </div>
            </div>
            <p>
              Arbiters cannot back or apply to the work they judge. Delegated funding budget:{' '}
              {formatGnot(p.SessionCap)} GNOT per project/session credential; zero disables it.
              Session keys cannot select contributors, review, arbitrate, settle, refund or change
              project policy.
            </p>
            <p>
              This is an independently registered project space, not proof of repository ownership.
              All council addresses and thresholds are part of its immutable policy digest.
            </p>
          </details>
        )}
        {page.kind === 'verify' ? (
          <WorkReceipt />
        ) : loading && !t && page.kind !== 'home' ? (
          <p role="status">Reading the verified workspace…</p>
        ) : t && p ? (
          <>
            <div className="work-detail-heading">
              <span className={`work-state ${t.State}`}>
                {expired(t) ? 'Deadline elapsed' : stateNames[t.State]}
              </span>
              <a href={link('projects', p.ID)}>
                Project milestones <ArrowUpRight size={14} />
              </a>
            </div>
            <div className="work-detail">
              <div>
                <article className="work-panel">
                  <span className="work-eyebrow">
                    MILESTONE {t.ID} · GITHUB ISSUE #{t.Issue}
                  </span>
                  <h2>{t.Title}</h2>
                  <p>{t.Deliverable}</p>
                  <a
                    className="work-inline-link"
                    href={`https://github.com/${p.Repository}/issues/${t.Issue}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open the issue <ArrowUpRight size={14} />
                  </a>
                  <div className="work-deadlines">
                    {[
                      ['Work due', t.WorkBy],
                      ['Review due', t.ReviewBy],
                      ['Resolve / settle by', t.ResolveBy],
                    ].map(([label, value]) => (
                      <div key={String(label)}>
                        <span>{label}</span>
                        <strong>{date(Number(value))}</strong>
                      </div>
                    ))}
                  </div>
                </article>
                <article className="work-panel">
                  <div className="work-section-heading">
                    <h2>
                      <Users size={18} /> Contributor selection
                    </h2>
                    <span>{t.Applications.length}/16 applications</span>
                  </div>
                  {t.Worker ? (
                    <p>
                      Assigned to <a href={link('people', t.Worker)}>{t.Worker}</a>. Their signed
                      application accepted these fixed terms.
                    </p>
                  ) : (
                    <p>
                      Applications accept the published scope, deadlines and policy. Assignment
                      opens once the funding target is reached.
                    </p>
                  )}
                  {t.Applications.map((a) => (
                    <div className="work-entry" key={a.Who}>
                      <a href={link('people', a.Who)}>{shortAddress(a.Who)}</a>
                      <p>{a.Pitch}</p>
                      {t.State === 'open' && p.Owner === actor && (
                        <button
                          className="work-button subtle"
                          disabled={
                            !canSign ||
                            t.Funded !== t.Target ||
                            t.Backers.some((b) => b.Who === a.Who)
                          }
                          onClick={() =>
                            confirm(
                              'Assign',
                              [String(t.ID), t.Digest, a.Who],
                              'Assign this contributor',
                              `Assign ${a.Who} to the fixed milestone terms. Their application already consented to this scope.`,
                            )
                          }
                        >
                          Select contributor
                        </button>
                      )}
                    </div>
                  ))}
                  {t.State === 'open' &&
                    actor &&
                    actor !== p.Owner &&
                    !p.Reviewers.includes(actor) &&
                    !p.Arbiters.includes(actor) &&
                    !t.Backers.some((b) => b.Who === actor) &&
                    !expired(t) && (
                      <button
                        className="work-button"
                        disabled={!canSign}
                        onClick={() => open('apply')}
                      >
                        Apply to this milestone
                      </button>
                    )}
                </article>
                <article className="work-panel">
                  <h2>
                    <GitPullRequest size={18} /> Revision and review
                  </h2>
                  {t.PR ? (
                    <>
                      <a
                        href={`https://github.com/${p.Repository}/pull/${t.PR}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Pull request #{t.PR} ↗
                      </a>
                      <p>Submission revision {t.Revision}</p>
                      <code className="work-hash">{t.Commit}</code>
                      <div className="work-github">
                        <span className="work-eyebrow">GITHUB NOW</span>
                        <p>
                          {github
                            ? `PR ${github.state}. ${github.commit === t.Commit ? 'The current head matches the submitted revision.' : 'The current head changed. A fresh submission is required before approval.'}`
                            : 'Current GitHub metadata is unavailable. The on-chain revision remains inspectable.'}
                        </p>
                      </div>
                    </>
                  ) : (
                    <p>The selected contributor can attach a public PR at an exact commit.</p>
                  )}
                  {t.Votes.map((v) => (
                    <div className="work-entry" key={v.Who}>
                      <span>
                        {v.Accept ? 'Accepted' : 'Changes requested'} ·{' '}
                        <a href={link('people', v.Who)}>{shortAddress(v.Who)}</a>
                      </span>
                      <p>{v.Note || 'Accepted the submitted revision.'}</p>
                    </div>
                  ))}
                  <p>
                    {t.Votes.filter((v) => v.Accept).length} of {p.Quorum} required approvals. Each
                    new submission clears earlier votes.
                  </p>
                  <div className="work-actions">
                    {t.Worker === actor &&
                      ['assigned', 'submitted', 'changes'].includes(t.State) &&
                      Date.now() < t.WorkBy && (
                        <button
                          className="work-button"
                          disabled={!canSign}
                          onClick={() => open('submit')}
                        >
                          Submit revision
                        </button>
                      )}
                    {p.Reviewers.includes(actor) &&
                      t.State === 'submitted' &&
                      !t.Votes.some((v) => v.Who === actor) &&
                      Date.now() < t.ReviewBy && (
                        <button
                          className="work-button primary"
                          disabled={!canSign}
                          onClick={() => open('review')}
                        >
                          Review exact revision
                        </button>
                      )}
                  </div>
                </article>
                {(t.Dispute || t.State === 'disputed') && (
                  <article className="work-panel">
                    <h2>
                      <Scale size={18} /> Dispute and resolution
                    </h2>
                    <p>{t.Dispute}</p>
                    {t.Decisions.map((d) => (
                      <div className="work-entry" key={d.Who}>
                        <span>
                          {shortAddress(d.Who)} · {(d.BasisPoints / 100).toFixed(2)}% to contributor
                        </span>
                        <p>{d.Note}</p>
                      </div>
                    ))}
                    <p>
                      {p.ArbiterQuorum} matching allocation votes are required before settlement.
                      Each backer can then claim their own remaining share.
                    </p>
                    {t.State === 'disputed' &&
                      p.Arbiters.includes(actor) &&
                      !t.Decisions.some((d) => d.Who === actor) && (
                        <button
                          className="work-button"
                          disabled={!canSign}
                          onClick={() => open('resolve')}
                        >
                          Record arbitration vote
                        </button>
                      )}
                  </article>
                )}
                {t.State === 'settled' && <WorkReceipt task={t} project={p} />}
                {t.Rating > 0 && (
                  <article className="work-panel">
                    <h2>
                      <Star size={18} /> Owner feedback · {t.Rating}/5
                    </h2>
                    <p>{t.RatingNote || 'Rating recorded by the project owner.'}</p>
                  </article>
                )}
              </div>
              <aside>
                <article className="work-panel work-funding">
                  <span className="work-eyebrow">SHARED MILESTONE FUNDING</span>
                  <strong>
                    {formatGnot(t.Funded)} <small>/ {formatGnot(t.Target)} GNOT</small>
                  </strong>
                  <progress
                    value={Number(t.Funded)}
                    max={Number(t.Target)}
                    aria-label="Funding progress"
                  />
                  <p>{t.Backers.length} backers · exact native ugnot accounting</p>
                  <div className="work-actions">
                    {t.State === 'open' && !expired(t) && BigInt(t.Funded) < BigInt(t.Target) && (
                      <button
                        className="work-button primary"
                        disabled={!canSign || p.Arbiters.includes(actor)}
                        onClick={() => open('fund')}
                      >
                        <Coins size={16} /> Back this milestone
                      </button>
                    )}
                    {['approved', 'resolved'].includes(t.State) && !expired(t) && (
                      <button
                        className="work-button primary"
                        disabled={!canSign}
                        onClick={() =>
                          confirm(
                            'Settle',
                            [String(t.ID), t.Digest, t.Evidence],
                            'Settle and publish',
                            'Execute the approved allocation and independent Threads publication in the same transaction.',
                          )
                        }
                      >
                        <CheckCircle2 size={16} /> Settle and publish
                      </button>
                    )}
                    {expired(t) && (
                      <button
                        className="work-button"
                        disabled={!canSign}
                        onClick={() =>
                          confirm(
                            'Expire',
                            [String(t.ID), t.Digest],
                            'Close the expired milestone',
                            'Close this unresolved milestone so every backer can claim their original contribution.',
                          )
                        }
                      >
                        Close expired milestone
                      </button>
                    )}
                    {refundable(t, actor) > 0n && (
                      <button
                        className="work-button"
                        disabled={!canSign}
                        onClick={() =>
                          confirm(
                            'Refund',
                            [String(t.ID), t.Digest],
                            'Claim your refund',
                            `Return ${formatGnot(refundable(t, actor).toString())} GNOT to your connected wallet.`,
                          )
                        }
                      >
                        Claim {formatGnot(refundable(t, actor).toString())} GNOT refund
                      </button>
                    )}
                  </div>
                  {t.Backers.map((b) => (
                    <div className="work-backer" key={b.Who}>
                      <a href={link('people', b.Who)}>{shortAddress(b.Who)}</a>
                      <span>
                        {formatGnot(b.Amount)} GNOT{b.Claimed ? ' · refund claimed' : ''}
                      </span>
                    </div>
                  ))}
                  {t.State === 'settled' && (
                    <div className="work-allocation">
                      <p>
                        Contributor paid <strong>{formatGnot(t.Paid)} GNOT</strong>
                      </p>
                      <p>
                        Backer refunds claimed <strong>{formatGnot(t.Refunded)} GNOT</strong>
                      </p>
                      <p>
                        Allocation{' '}
                        <strong>{(t.BasisPoints / 100).toFixed(2)}% to contributor</strong>
                      </p>
                    </div>
                  )}
                </article>
                <article className="work-panel">
                  <h3>Review & arbitration policy</h3>
                  <p>
                    {p.Quorum}/{p.Reviewers.length} reviewer approvals; {p.ArbiterQuorum}/
                    {p.Arbiters.length} matching arbiter votes for a dispute.
                  </p>
                  <a href={link('projects', p.ID)}>Inspect all council addresses ↗</a>
                  <p>
                    The named councils are trusted decision-makers. An unresolved or unsettled
                    milestone expires into backer refunds at the published deadlines.
                  </p>
                  <div className="work-actions">
                    {actor &&
                      (actor === p.Owner || actor === t.Worker) &&
                      ['submitted', 'changes', 'approved'].includes(t.State) &&
                      !expired(t) && (
                        <button
                          className="work-button subtle"
                          disabled={!canSign}
                          onClick={() => open('dispute')}
                        >
                          Open dispute
                        </button>
                      )}
                    {actor &&
                      (actor === p.Owner || actor === t.Worker) &&
                      !['cancelled', 'settled'].includes(t.State) && (
                        <button
                          className="work-button subtle"
                          disabled={!canSign}
                          onClick={() =>
                            confirm(
                              'Cancel',
                              [
                                String(t.ID),
                                t.Digest,
                                String(actor === p.Owner ? !t.OwnerCancel : !t.WorkerCancel),
                              ],
                              'Update cancellation consent',
                              'Before assignment the owner may cancel. After assignment, both owner and contributor must consent. Funds remain refundable to their original backers.',
                            )
                          }
                        >
                          {(actor === p.Owner ? t.OwnerCancel : t.WorkerCancel)
                            ? 'Revoke cancellation'
                            : 'Consent to cancellation'}
                        </button>
                      )}
                    {p.Owner === actor &&
                      t.State === 'settled' &&
                      !t.Rating &&
                      BigInt(t.Paid) > 0n && (
                        <button
                          className="work-button subtle"
                          disabled={!canSign}
                          onClick={() => open('rate')}
                        >
                          Rate paid contribution
                        </button>
                      )}
                  </div>
                </article>
              </aside>
            </div>
          </>
        ) : (
          <>
            {actor && inbox.length > 0 && (
              <section className="work-inbox" aria-label="Your action inbox">
                <div>
                  <Bell size={19} />
                  <strong>{inbox.length} actions need attention</strong>
                  <span>From the milestones loaded below</span>
                </div>
                {inbox.slice(0, 5).map(({ t, label }, i) => (
                  <a key={t.ID + label + i} href={link('tasks', t.ID)}>
                    <span>{label}</span>
                    <strong>{t.Title}</strong>
                    <ArrowUpRight size={15} />
                  </a>
                ))}
              </section>
            )}
            <div className="work-list-toolbar">
              <div role="group" aria-label="Milestone filters">
                {[
                  ['all', 'All work'],
                  ['actions', 'My actions'],
                  ['settled', 'Settled'],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    aria-pressed={tab === value}
                    onClick={() => setTab(value as typeof tab)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label>
                <Search size={15} />
                <input
                  aria-label="Search milestones"
                  placeholder="Find a milestone or repository"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
            </div>
            <section className="work-task-list" aria-label="Milestones">
              {display.map((t) => {
                const p = policies.get(t.Project);
                return (
                  <a href={link('tasks', t.ID)} className="work-task-row" key={t.ID}>
                    <div>
                      <span>
                        {p?.Repository} · #{t.Issue}
                      </span>
                      <h3>{t.Title}</h3>
                      <p>
                        {t.Applications.length} applicants ·{' '}
                        {t.Votes.filter((v) => v.Accept).length}/{p?.Quorum} approvals
                        {t.Worker ? ` · ${shortAddress(t.Worker)}` : ''}
                      </p>
                    </div>
                    <div className="work-row-funds">
                      <strong>
                        {formatGnot(t.Funded)} / {formatGnot(t.Target)} GNOT
                      </strong>
                      <span>{t.Backers.length} backers</span>
                    </div>
                    <span className={`work-state ${t.State}`}>
                      {expired(t) ? 'Deadline elapsed' : stateNames[t.State]}
                    </span>
                    <ArrowUpRight size={17} />
                  </a>
                );
              })}
              {!display.length && !loading && (
                <div className="work-empty">
                  <Layers3 size={30} />
                  <h2>
                    {tab === 'actions'
                      ? 'No pending actions in this view.'
                      : 'A clear place to start the next contribution.'}
                  </h2>
                  <p>
                    {actor
                      ? 'Create a project space or open a milestone to back, apply and follow its progress.'
                      : 'Read the public records freely. Connect Adena on the selected network when you want to create, back or contribute.'}
                  </p>
                </div>
              )}
            </section>
            {more && (
              <button
                className="work-button"
                disabled={loading}
                onClick={() => void load(page, Math.min(...tasks.map((t) => t.ID)))}
              >
                Load older milestones
              </button>
            )}
          </>
        )}
        {page.kind === 'home' && (
          <Contributors addresses={tasks.map((t) => t.Worker).filter(Boolean)} />
        )}
        <footer className="work-footer">
          <span>Bagley · {isMainnet ? 'Mainnet GNOT' : 'Testnet GNOT'} · No platform fee</span>
          <a href="https://github.com/isharik/Bagley" target="_blank" rel="noreferrer">
            Source, agent tools & verification ↗
          </a>
          <a href="?network=onyx#/milestones/2">Earlier Onyx milestone records ↗</a>
        </footer>
      </main>
      {modal && (
        <WorkForms
          modal={modal}
          p={p}
          t={t}
          actor={actor}
          profile={profile}
          busy={busy}
          error={error}
          confirmation={confirmation}
          imported={imported}
          issueUrl={issueUrl}
          chooseIssue={chooseIssue}
          onReconnect={() => void run(async () => setActor(await connectWallet(network)))}
          onSubmit={submitForm}
          onIssueUrl={(url) => {
            setIssueUrl(url);
            setImported(undefined);
          }}
          onConfirm={() => void run(() => sign(confirmation!.fn, confirmation!.args))}
          onClose={() => {
            if (!busy) {
              setModal(undefined);
              setError('');
            }
          }}
        />
      )}
    </div>
  );
}
