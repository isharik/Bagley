import { useEffect, useState } from 'react';
import {
  FileText,
  BookOpen,
  Code2,
  Wallet,
  LogOut,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  FlaskConical,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { shortAddress, type NetworkConfig } from './domain';
import { PEOPLE } from './rehearsal';
import { useWorkspace, type Mode } from './hooks/useWorkspace';
import { Logo } from './components/Logo';
import { Avatar } from './components/ui';
import { AgreementList } from './components/AgreementList';
import { AgreementDetail } from './components/AgreementDetail';
import { AgreementForms, type FormKind } from './components/AgreementForms';
import { ProtocolGuide } from './components/ProtocolGuide';
type View = 'agreements' | 'guide' | 'developers';
export default function Workspace({
  config,
  initialMode,
  onHome,
}: {
  config: NetworkConfig;
  initialMode: Mode;
  onHome: () => void;
}) {
  const [mode, setMode] = useState(initialMode);
  const [view, setView] = useState<View>('agreements');
  const [selected, setSelected] = useState<string | null>(null);
  const [modal, setModal] = useState<FormKind | null>(null);
  const [mobile, setMobile] = useState(false);
  const [, setTick] = useState(0);
  const c = useWorkspace(config, mode);
  const current = c.agreements.find((a) => a.id === selected);
  useEffect(() => {
    const timer = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(timer);
  }, []);
  function navigate(next: View) {
    setView(next);
    setSelected(null);
    setMobile(false);
  }
  function switchMode(next: Mode) {
    setMode(next);
    setSelected(null);
    setModal(null);
    c.setError('');
    c.setNotice('');
  }
  function openForm(kind: FormKind) {
    if (mode === 'live' && !c.wallet) {
      c.setError('Connect your wallet before participating.');
      return;
    }
    c.setError('');
    setModal(kind);
  }
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <aside className={`sidebar ${mobile ? 'is-open' : ''}`}>
        <a
          className="brand"
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            onHome();
          }}
          aria-label="Bagley home"
        >
          <Logo size={34} />
        </a>
        <button
          className="mobile-close icon-button"
          onClick={() => setMobile(false)}
          aria-label="Close navigation"
        >
          <X />
        </button>
        <div className="workspace-label">YOUR WORKSPACE</div>
        <nav aria-label="Main navigation">
          {[
            { id: 'agreements' as const, label: 'Agreements', icon: FileText },
            { id: 'guide' as const, label: 'How it works', icon: BookOpen },
            { id: 'developers' as const, label: 'For developers', icon: Code2 },
          ].map((n) => (
            <button
              key={n.id}
              className={`nav-item ${view === n.id ? 'active' : ''}`}
              onClick={() => navigate(n.id)}
            >
              <n.icon size={18} />
              {n.label}
              {n.id === 'agreements' && <span className="nav-count">{c.agreements.length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <ShieldCheck size={19} />
            <strong>
              Independent promises.
              <br />
              One shared outcome.
            </strong>
            <p>
              Built on Gno.land.
              <br />
              Designed for working together.
            </p>
          </div>
          <a
            className="source-link"
            href="https://github.com/isharik/Bagley"
            target="_blank"
            rel="noreferrer"
          >
            <Code2 size={15} />
            Open source
            <ExternalLink size={13} />
          </a>
          <div className="sidebar-foot">
            <span>Bagley v0.1</span>
            <span>TESTNET ONLY</span>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="mobile-menu icon-button"
              onClick={() => setMobile(true)}
              aria-label="Open navigation"
            >
              <Menu />
            </button>
            <button onClick={onHome}>Home</button>
            <ChevronRight size={13} />
            <button onClick={() => navigate('agreements')}>
              {view === 'guide'
                ? 'How it works'
                : view === 'developers'
                  ? 'For developers'
                  : 'Agreements'}
            </button>
            {current && (
              <>
                <ChevronRight size={13} />
                <span className="breadcrumb-current">BG-{current.id.padStart(3, '0')}</span>
              </>
            )}
          </div>
          <div className="topbar-actions">
            <label className="network-select">
              <span className={`network-dot ${mode === 'rehearsal' ? 'rehearsal' : ''}`} />
              <select
                aria-label="Network mode"
                value={mode}
                onChange={(e) => switchMode(e.target.value as Mode)}
              >
                <option value="live">
                  {config.chainId === 'gnoland-1' ? 'Gno mainnet' : 'Onyx testnet'}
                </option>
                <option value="rehearsal">Rehearsal</option>
              </select>
              <ChevronDown size={12} />
            </label>
            {mode === 'live' ? (
              <button
                className="button wallet-button"
                disabled={!!c.busy}
                onClick={() => (c.wallet ? c.setWallet('') : void c.connect())}
              >
                {c.wallet ? (
                  <>
                    <Avatar address={c.wallet} small />
                    {shortAddress(c.wallet)}
                    <LogOut size={14} />
                  </>
                ) : (
                  <>
                    <Wallet size={16} />
                    Connect wallet
                  </>
                )}
              </button>
            ) : (
              <label className="persona-select">
                <Avatar address={c.actor} small />
                <select
                  aria-label="Rehearsal participant"
                  value={c.actor}
                  onChange={(e) => c.setActor(e.target.value)}
                >
                  {PEOPLE.map((p) => (
                    <option key={p.address} value={p.address}>
                      {p.name} · {p.role}
                    </option>
                  ))}
                </select>
                <ChevronDown size={12} />
              </label>
            )}
          </div>
        </header>
        {mode === 'rehearsal' && (
          <div className="rehearsal-banner">
            <FlaskConical size={15} />
            <span>
              <strong>Rehearsal workspace</strong> · Local sample data. No real funds or blockchain
              transactions.
            </span>
            <button onClick={() => switchMode('live')}>View selected network</button>
          </div>
        )}
        <main id="main-content">
          <div className="messages" aria-live="polite">
            {c.error && !modal && (
              <div className="message error" role="alert">
                <AlertCircle size={18} />
                <span>{c.error}</span>
                <button onClick={() => c.setError('')} aria-label="Dismiss error">
                  <X size={16} />
                </button>
              </div>
            )}
            {c.notice && (
              <div className="message success" role="status">
                <CheckCircle2 size={18} />
                <span>{c.notice}</span>
                <button onClick={() => c.setNotice('')} aria-label="Dismiss notification">
                  <X size={16} />
                </button>
              </div>
            )}
          </div>
          {view === 'agreements' &&
            (current ? (
              <AgreementDetail
                agreement={current}
                controller={c}
                mode={mode}
                config={config}
                onBack={() => setSelected(null)}
                onReview={() => openForm('review')}
                onRevise={() => openForm('revise')}
                onCancel={() => openForm('cancel')}
              />
            ) : (
              <AgreementList
                controller={c}
                mode={mode}
                onSelect={setSelected}
                onCreate={() => openForm('create')}
                onGuide={() => navigate('guide')}
                onRehearsal={() => switchMode('rehearsal')}
              />
            ))}
          {view !== 'agreements' && (
            <ProtocolGuide
              developer={view === 'developers'}
              config={config}
              onRegister={() => openForm('register')}
              onRehearsal={() => {
                switchMode('rehearsal');
                navigate('agreements');
              }}
            />
          )}
        </main>
        <footer className="main-footer">
          <span>
            <Logo wordmark={false} size={16} />
            Commit together.
          </span>
          <span>
            {mode === 'rehearsal' ? (
              <>
                <FlaskConical size={13} />
                Local rehearsal
              </>
            ) : (
              <>
                <span className={`network-dot ${!c.block ? 'offline' : ''}`} />
                {c.block
                  ? `${config.chainId} · Block ${Number(c.block).toLocaleString()}`
                  : `${config.chainId} · Not connected`}
              </>
            )}
          </span>
        </footer>
      </div>
      {modal && (
        <AgreementForms
          kind={modal}
          agreement={current}
          controller={c}
          mode={mode}
          onClose={() => setModal(null)}
          onCreated={setSelected}
        />
      )}
    </div>
  );
}
