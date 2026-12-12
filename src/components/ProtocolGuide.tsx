import {
  Code2,
  Plus,
  ExternalLink,
  FileText,
  CheckCheck,
  Link2,
  Undo2,
  ShieldCheck,
} from 'lucide-react';
import { applicationPath } from '../client';
import type { NetworkConfig } from '../domain';
export function ProtocolGuide({
  developer,
  config,
  onRegister,
  onRehearsal,
}: {
  developer: boolean;
  config: NetworkConfig;
  onRegister: () => void;
  onRehearsal: () => void;
}) {
  if (developer)
    return (
      <>
        <section className="page-heading">
          <div>
            <div className="eyebrow">SMALL SURFACE. EXPLICIT AUTHORITY.</div>
            <h1>Built to be inspected.</h1>
            <p>One stateless package. Four realms. No hidden executor.</p>
          </div>
          <a
            className="button"
            href="https://github.com/isharik/Bagley"
            target="_blank"
            rel="noreferrer"
          >
            <Code2 size={17} />
            View source
          </a>
        </section>
        <div className="developer-grid">
          <section className="card">
            <h2>Protocol components</h2>
            {['terms', 'coordinator', 'escrow', 'roles', 'publications'].map((name) => (
              <div className="component-row" key={name}>
                <Code2 size={16} />
                <div>
                  <strong>{name}</strong>
                  <small>
                    {name === 'terms'
                      ? 'Canonical hashing and validation'
                      : name === 'coordinator'
                        ? 'Versioned consent and fixed execution'
                        : name === 'escrow'
                          ? 'Exact deposits and independent refunds'
                          : name === 'roles'
                            ? 'Project ownership and permission changes'
                            : 'Curator consent and collaboration records'}
                  </small>
                </div>
                {name !== 'terms' && config.deployed && (
                  <a
                    aria-label={`Inspect ${name} realm`}
                    href={`${config.web}/${applicationPath(config, name).replace('gno.land/', '')}$source`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink size={15} />
                  </a>
                )}
              </div>
            ))}
          </section>
          <section className="card developer-actions">
            <h2>Register your project</h2>
            <p>
              Sign as the project owner. Registration creates a project in the permissions realm so
              it can participate in agreements.
            </p>
            <button className="button primary" onClick={onRegister}>
              <Plus size={16} />
              Register project
            </button>
            <hr />
            <h2>Verify an integration</h2>
            <p>
              The initial release supports the three shipped integrations. Additional applications
              require reviewed code and a new coordinator version.
            </p>
            <a
              className="text-button"
              href="https://github.com/isharik/Bagley/blob/main/docs/INTEGRATION.md"
              target="_blank"
              rel="noreferrer"
            >
              Integration guide
              <ExternalLink size={14} />
            </a>
          </section>
        </div>
        <section className="card terms-card">
          <h2>Deployment</h2>
          <dl>
            <div>
              <dt>Network</dt>
              <dd>Network · {config.chainId}</dd>
            </div>
            <div>
              <dt>Coordinator</dt>
              <dd className="hash">{config.realm || 'Awaiting deployment'}</dd>
            </div>
            <div>
              <dt>Verification</dt>
              <dd>
                {config.deployed
                  ? 'Inspect live source and committed transactions'
                  : 'Not deployed yet'}
              </dd>
            </div>
          </dl>
        </section>
      </>
    );
  const steps = [
    {
      icon: FileText,
      title: 'Write the exact agreement',
      text: 'Name the sponsor, contributor, project owner, and curator. Specify the deposit, project role, and expiry. The owner registers the project first.',
    },
    {
      icon: CheckCheck,
      title: 'Approve your part',
      text: 'Each participant reviews the same version. Project and publication consent is also recorded in its own application realm. New terms invalidate past consent.',
    },
    {
      icon: Link2,
      title: 'Commit together',
      text: 'Anyone submits execution when every part is ready. The coordinator rechecks current authorizations and performs all three effects in one transaction.',
    },
    {
      icon: Undo2,
      title: 'Keep a way out',
      text: 'Revoke before execution. The sponsor can cancel. After cancellation or expiry, deposits are refundable. Expiry withdrawal works directly at escrow.',
    },
  ];
  return (
    <>
      <section className="page-heading">
        <div>
          <div className="eyebrow">THE PROTOCOL, IN PLAIN LANGUAGE</div>
          <h1>
            A shared yes.
            <br />A single outcome.
          </h1>
          <p>Independent people can agree without handing over control.</p>
        </div>
        <ShieldCheck className="guide-hero-icon" size={66} />
      </section>
      <div className="guide-grid">
        {steps.map((s) => (
          <section className="card guide-card" key={s.title}>
            <span className="guide-icon">
              <s.icon size={23} />
            </span>
            <h2>{s.title}</h2>
            <p>{s.text}</p>
          </section>
        ))}
      </div>
      <section className="card scope-note">
        <h2>Understand the boundary</h2>
        <p>
          Bagley enforces the named on-chain changes. It does not guarantee future work, physical
          delivery, external services, or permanent permissions. Project owners retain normal
          management rights after execution. A simulation does not reserve chain state. Testnet GNOT
          has no mainnet value.
        </p>
      </section>
      <button className="button primary" onClick={onRehearsal}>
        Try the complete workflow
      </button>
    </>
  );
}
