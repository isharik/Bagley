import { selectedNetwork, isMainnet } from '../networks';
import { NetworkSelector } from './NetworkSelector';
import { useState } from 'react';
import {
  Check,
  CheckCheck,
  Coins,
  Users,
  FileText,
  Link2,
  ExternalLink,
  ShieldCheck,
  Code2,
  Plus,
  RotateCcw,
  LockKeyhole,
  Layers,
} from 'lucide-react';
import { Logo } from './Logo';
import type { NetworkConfig } from '../domain';
import './home.css';
interface Props {
  config: NetworkConfig;
  onOpen: (mode: 'live' | 'rehearsal') => void;
}
const promises = [
  {
    name: 'The sponsor',
    action: 'Releases the funding',
    icon: Coins,
    color: 'blue',
  },
  {
    name: 'The project owner',
    action: 'Grants maintainer access',
    icon: Users,
    color: 'violet',
  },
  {
    name: 'The community',
    action: 'Publishes the collaboration',
    icon: FileText,
    color: 'green',
  },
] as const;
export default function HomePage({ config, onOpen }: Props) {
  const [approved, setApproved] = useState([true, false, false]);
  const [executed, setExecuted] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const ready = approved.every(Boolean);
  const approvals = approved.filter(Boolean).length;
  function toggle(i: number) {
    if (executed) return;
    setApproved((current) => current.map((v, j) => (i === j ? !v : v)));
  }
  const source = 'https://github.com/isharik/Bagley';
  return (
    <div className="home-page">
      <a className="skip-link" href="#home-main">
        Skip to content
      </a>
      <div className="home-grid-bg" aria-hidden="true" />
      <header className="home-nav">
        <a href="#" aria-label="Bagley home">
          <Logo size={35} />
        </a>
        <nav className={showMenu ? 'expanded' : ''} aria-label="Homepage navigation">
          <a href="#how-it-works" onClick={() => setShowMenu(false)}>
            The idea
          </a>
          <a href="#the-protocol" onClick={() => setShowMenu(false)}>
            The protocol
          </a>
          <a href="#/passport/2" onClick={() => setShowMenu(false)}>
            Settlement Passport
          </a>
          <a href={source} target="_blank" rel="noreferrer">
            Source code
            <ExternalLink size={12} />
          </a>
        </nav>
        <div className="home-nav-right">
          <NetworkSelector />
          <span className="home-network">
            <span />
            {selectedNetwork.label}
          </span>
          <button className="home-button dark compact" onClick={() => onOpen('live')}>
            Open contributor workspace
          </button>
          <button
            className="home-menu"
            aria-label="Toggle menu"
            aria-expanded={showMenu}
            onClick={() => setShowMenu(!showMenu)}
          >
            <span />
            <span />
          </button>
        </div>
      </header>
      <main id="home-main">
        <section className="home-hero">
          <div className="hero-intro">
            <a className="release-tag" href="#the-protocol">
              <span className="release-badge">MEET BAGLEY</span>
              Open-source work. Accountable outcomes.
            </a>
            <h1>
              Good work.
              <br />
              Clear terms.{' '}
              <span className="hero-last-line">
                Proof included<span className="period-block">.</span>
              </span>
            </h1>
            <p>
              Back GitHub milestones together. Select contributors and review an exact revision.
              <br className="hero-break" /> Settle the outcome with evidence anyone can inspect.
            </p>
            <div className="hero-actions">
              <button className="home-button blue" onClick={() => onOpen('live')}>
                Open contributor workspace
                <Plus size={16} />
              </button>
              <button className="home-button plain" onClick={() => onOpen('rehearsal')}>
                Explore the rehearsal
              </button>
            </div>
            <div className="hero-fineprint">
              <ShieldCheck size={14} />
              <span>Open source</span>
              <i />
              <span>Gno-native</span>
              <i />
              <span>{isMainnet ? 'Mainnet selected' : 'Testnet only'}</span>
            </div>
          </div>
          <div className="hero-object">
            <div className="object-orbit orbit-one" />
            <div className="object-orbit orbit-two" />
            <div
              className={`object-card ${ready ? 'is-ready' : ''} ${executed ? 'is-executed' : ''}`}
            >
              <div className="object-card-top">
                <div className="object-card-brand">
                  <Logo wordmark={false} size={24} />
                </div>
                <div className="object-card-label">
                  <span>SHARED AGREEMENT</span>
                  <strong>The Commons</strong>
                </div>
                <div className={`object-status ${executed ? 'done' : ''}`}>
                  {executed ? (
                    <>
                      <CheckCheck size={12} />
                      Executed
                    </>
                  ) : (
                    <>
                      <span />
                      {ready ? 'Ready' : 'In progress'}
                    </>
                  )}
                </div>
              </div>
              <h2>
                We’re in.
                <br />
                <span>If you’re in.</span>
              </h2>
              <p className="object-description">Three independent approvals. One set of terms.</p>
              <div className="promise-list">
                {promises.map((p, i) => (
                  <button
                    key={p.name}
                    className={`home-promise ${approved[i] ? 'approved' : ''} ${p.color}`}
                    onClick={() => toggle(i)}
                    disabled={executed}
                    aria-pressed={approved[i]}
                    aria-label={`${approved[i] ? 'Revoke' : 'Approve'} ${p.name.toLowerCase()} in illustration`}
                  >
                    <span className="home-promise-icon">
                      <p.icon size={17} />
                    </span>
                    <span className="home-promise-text">
                      <strong>{p.name}</strong>
                      <small>{p.action}</small>
                    </span>
                    <span className="promise-check">
                      {approved[i] ? <Check size={12} /> : <Plus size={12} />}
                    </span>
                  </button>
                ))}
              </div>
              <div className="object-card-bottom">
                <div className="approval-summary" aria-live="polite">
                  <strong className="approval-count">
                    {approvals}
                    <span>/3</span>
                  </strong>
                  <div className="approval-summary-copy">
                    <span>
                      {executed
                        ? 'Committed together'
                        : ready
                          ? 'Every promise is ready'
                          : 'Independent approvals'}
                    </span>
                    <div className="approval-bars" aria-hidden="true">
                      {approved.map((v, i) => (
                        <span key={i} className={v ? 'filled' : ''} />
                      ))}
                    </div>
                  </div>
                </div>
                <button
                  className={`object-commit ${executed ? 'executed' : ''}`}
                  disabled={!ready || executed}
                  onClick={() => setExecuted(true)}
                >
                  {executed ? (
                    <>
                      <CheckCheck size={14} />
                      Committed
                    </>
                  ) : (
                    <>
                      <Link2 size={14} />
                      Commit together
                    </>
                  )}
                </button>
              </div>
            </div>
            <div className="object-caption">
              <span className="caption-marker" />
              <span>
                {executed
                  ? 'Every promise kept, together.'
                  : ready
                    ? 'Every promise is ready. Try committing.'
                    : `Try it. ${3 - approvals} more ${3 - approvals === 1 ? 'approval' : 'approvals'} to make it happen.`}
              </span>
              <button
                aria-label="Reset illustration"
                onClick={() => {
                  setExecuted(false);
                  setApproved([true, false, false]);
                }}
              >
                <RotateCcw size={12} />
              </button>
            </div>
            <span className="illustration-label">
              <ShieldCheck size={13} /> Interactive preview · No transaction is sent
            </span>
          </div>
        </section>
        <div className="home-proof-strip">
          <div>
            <span className="strip-cross">+</span>
            <strong>One outcome.</strong>
            <span>Not a sequence of favors.</span>
          </div>
          <div>
            <LockKeyhole size={15} />
            <span>Each application keeps its own authority.</span>
          </div>
          <div>
            <Code2 size={15} />
            <span>Every rule, readable on-chain.</span>
          </div>
        </div>
        <section className="home-passport" aria-labelledby="passport-highlight">
          <div>
            <span className="section-label">NEW · SETTLEMENT PASSPORT</span>
            <h2 id="passport-highlight">
              The work ships.
              <br />
              The evidence travels.
            </h2>
            <p>
              Take the approved commit, payment and independent receipt with you. A portable
              passport checks them against public chain records—even the transfer and publication in
              the same transaction. No wallet required.
            </p>
            <a className="home-button blue" href="?network=onyx#/work/tasks/1">
              Verify a real settlement <ExternalLink size={15} />
            </a>
          </div>
          <div className="home-passport-record">
            <span>CONTRIBUTION WORKSPACE · PUBLIC EVIDENCE</span>
            <strong>Accepted code. Accountable payment.</strong>
            <ol>
              <li>
                <Code2 size={17} /> Exact revision and reviewer quorum
              </li>
              <li>
                <Coins size={17} /> Shared backing and exact payout accounting
              </li>
              <li>
                <FileText size={17} /> Independent Threads receipt and portable passport
              </li>
            </ol>
            <p>Inspect the live checks before trusting the evidence.</p>
          </div>
        </section>
        <section className="home-work-capabilities" aria-label="A complete contribution workflow">
          {[
            [
              'Back a project',
              'Organize multiple milestones and let backers fund a specific scope together.',
            ],
            [
              'Choose the contributor',
              'Collect signed applications and select someone who accepted the published terms.',
            ],
            [
              'Review the exact code',
              'Use a named reviewer quorum. New revisions clear earlier approvals.',
            ],
            [
              'Resolve disagreements',
              'Agree on an arbitration council in advance, with exact allocations and backer refunds.',
            ],
            [
              'Build a work record',
              'Contributor profiles connect recorded payments, owner feedback and inspectable receipts.',
            ],
            [
              'Keep the next step clear',
              'A live action inbox and read-only agent tools help people and software follow the same workflow.',
            ],
          ].map(([title, copy]) => (
            <article key={title}>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </section>
        <section id="how-it-works" className="home-idea">
          <div className="section-label">
            <span className="label-line" />
            THE COORDINATION PROBLEM
          </div>
          <div className="idea-columns">
            <h2>
              Someone always
              <br />
              has to go first.
              <br />
              <span>Until now.</span>
            </h2>
            <div className="idea-copy">
              <p>
                A sponsor waits for access. A project owner waits for funding. A community waits for
                both.
              </p>
              <p>
                Bagley gives everyone the same way forward: approve the exact terms, keep control of
                your part, and commit only when every promise can be honored.
              </p>
              <a href="#the-protocol" className="home-inline-link">
                See what makes it possible
              </a>
            </div>
          </div>
          <div className="flow-track">
            <div className="flow-item">
              <span className="flow-icon">
                <FileText size={22} />
              </span>
              <span className="flow-kicker">DEFINE</span>
              <h3>Put it in writing.</h3>
              <p>
                Name the participants, the exact effects, and an expiry. Everyone sees the same
                agreement.
              </p>
            </div>
            <div className="flow-connector" aria-hidden="true">
              <span />
            </div>
            <div className="flow-item">
              <span className="flow-icon">
                <CheckCheck size={22} />
              </span>
              <span className="flow-kicker">AUTHORIZE</span>
              <h3>A yes with boundaries.</h3>
              <p>
                Each person approves their part. Changed terms or application state require a fresh
                agreement.
              </p>
            </div>
            <div className="flow-connector" aria-hidden="true">
              <span />
            </div>
            <div className="flow-item">
              <span className="flow-icon">
                <Link2 size={22} />
              </span>
              <span className="flow-kicker">COMMIT</span>
              <h3>All together. Or never.</h3>
              <p>
                One execution rechecks the commitments. A failed effect aborts every effect in that
                transaction.
              </p>
            </div>
          </div>
        </section>
        <section id="the-protocol" className="home-protocol">
          <div className="protocol-left">
            <div className="section-label">
              <span className="label-line" />
              ENGINEERED TO BE TRUSTED
            </div>
            <h2>
              The agreement
              <br />
              is the interface.
            </h2>
            <p>
              Readable source. Explicit authority.
              <br />A small protocol with a very specific job.
            </p>
            <a className="home-button outlined" href={source} target="_blank" rel="noreferrer">
              Inspect the code
              <Code2 size={16} />
            </a>
            <div className="protocol-version">
              <span />
              BAGLEY / 0.1<span className="version-separator">—</span>BUILT ON GNO.LAND
            </div>
          </div>
          <div className="protocol-right">
            <div className="technical-heading">
              <Layers size={16} />
              <span>FOUR REALMS. THREE EFFECTS. ONE EXECUTION.</span>
            </div>
            <div className="protocol-schema">
              <div className="schema-coordinator">
                <Logo wordmark={false} size={24} />
                <div>
                  <strong>coordinator</strong>
                  <small>Versioned agreements & exact consent</small>
                </div>
                <span>{config.realm.split('/').at(-1)}</span>
              </div>
              <div className="schema-branches">
                <div />
                <div />
                <div />
              </div>
              <div className="schema-apps">
                {[
                  { name: 'escrow', icon: Coins },
                  { name: 'roles', icon: Users },
                  { name: 'publications', icon: FileText },
                ].map((p) => (
                  <div key={p.name}>
                    <p.icon size={17} />
                    <span>{p.name}</span>
                    <small>Local authorization</small>
                  </div>
                ))}
              </div>
            </div>
            <div className="protocol-properties">
              <div>
                <Check size={14} />
                <span>Approvals bound to exact terms</span>
              </div>
              <div>
                <Check size={14} />
                <span>Revocable before execution</span>
              </div>
              <div>
                <Check size={14} />
                <span>State changes checked again</span>
              </div>
              <div>
                <Check size={14} />
                <span>Independent expiry refunds</span>
              </div>
            </div>
            <div className="protocol-boundary">
              <ShieldCheck size={16} />
              <p>
                Bagley guarantees the specified on-chain effects. Future work, real-world delivery,
                and permanent access remain outside its scope. Transaction fees still apply to
                failed execution.
              </p>
            </div>
          </div>
        </section>
        <section className="home-final">
          <div className="final-mark">
            <Logo wordmark={false} size={52} />
          </div>
          <div className="section-label">LESS “TRUST ME.” MORE “TOGETHER.”</div>
          <h2>
            Make your next
            <br />
            agreement a shared outcome.
          </h2>
          <p>Choose your network, or explore the local rehearsal without a wallet.</p>
          <div className="hero-actions">
            <button className="home-button blue" onClick={() => onOpen('live')}>
              Open Bagley
              <Plus size={16} />
            </button>
            <button className="home-button plain" onClick={() => onOpen('rehearsal')}>
              Try the rehearsal
            </button>
          </div>
          {config.deployed && (
            <a
              className="live-realm-link"
              href={`${config.web}/${config.realm.replace('gno.land/', '')}`}
              target="_blank"
              rel="noreferrer"
            >
              <span />
              View the deployed realm
              <ExternalLink size={12} />
            </a>
          )}
        </section>
      </main>
      <footer className="home-footer">
        <Logo size={27} />
        <span>Independent promises. One shared outcome.</span>
        <div>
          <a href={source} target="_blank" rel="noreferrer">
            GitHub
            <ExternalLink size={11} />
          </a>
          <a href="https://docs.gno.land" target="_blank" rel="noreferrer">
            Gno.land
            <ExternalLink size={11} />
          </a>
          <span>TESTNET ONLY</span>
        </div>
      </footer>
    </div>
  );
}
