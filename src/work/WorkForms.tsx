import type { FormEvent } from 'react';
import { Modal } from '../components/ui';
import { IssuePicker } from '../milestones/IssuePicker';
import type { GitHubEvidence } from '../milestones/github';
import { formatGnot } from '../domain';
import { WORK_REALM, type WorkProject, type WorkTask, type WorkProfile } from './model';
export type ModalKind =
  | 'project'
  | 'milestone'
  | 'fund'
  | 'apply'
  | 'submit'
  | 'review'
  | 'dispute'
  | 'resolve'
  | 'rate'
  | 'profile'
  | 'confirm';
interface Props {
  modal: ModalKind;
  p?: WorkProject;
  t?: WorkTask;
  actor: string;
  profile?: WorkProfile;
  busy: boolean;
  error: string;
  confirmation?: { title: string; detail: string; fn: string; args: string[] };
  imported?: GitHubEvidence;
  issueUrl: string;
  onReconnect: () => void;
  onClose: () => void;
  onConfirm: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  chooseIssue: (url: string) => void;
  onIssueUrl: (url: string) => void;
}
export function WorkForms({
  modal,
  p,
  t,
  actor,
  profile,
  busy,
  error,
  confirmation,
  imported,
  issueUrl,
  onReconnect,
  onClose,
  onConfirm,
  onSubmit,
  chooseIssue,
  onIssueUrl,
}: Props) {
  const labels: Record<ModalKind, string> = {
    project: 'Create a project space',
    milestone: 'Scope a funded milestone',
    fund: 'Back this milestone',
    apply: 'Apply to these terms',
    submit: 'Submit an exact revision',
    review: 'Review this contribution',
    dispute: 'Open a dispute',
    resolve: 'Record an arbitration vote',
    rate: 'Rate the paid contribution',
    profile: 'Your contributor profile',
    confirm: confirmation?.title ?? 'Review transaction',
  };
  const defaultDate = (days: number) =>
    new Date(Date.now() + days * 86400000 - new Date().getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  const reconnect = /wallet|adena|account|signing/i.test(error) && (
    <button className="work-button subtle" type="button" disabled={busy} onClick={onReconnect}>
      Reconnect Adena · keep this form
    </button>
  );
  return (
    <Modal title={labels[modal]} error={error} onClose={onClose}>
      {modal === 'confirm' ? (
        <div className="work-form">
          {reconnect}
          <p>{confirmation?.detail}</p>
          <code className="work-hash">
            {confirmation?.fn} · {WORK_REALM}
          </code>
          <button className="work-button primary" disabled={busy} onClick={onConfirm}>
            {busy ? 'Waiting for wallet…' : 'Review in Adena'}
          </button>
        </div>
      ) : (
        <form className="work-form" onSubmit={onSubmit}>
          {reconnect}
          {modal === 'project' && (
            <>
              <p>
                Register an independent project space for a public repository. Council policy is
                fixed for its lifetime.
              </p>
              <label>
                Project name
                <input name="title" required maxLength={100} />
              </label>
              <label>
                Public repository
                <input name="repository" placeholder="owner/repository" required />
              </label>
              <label>
                Reviewer wallets, comma-separated
                <textarea name="reviewers" defaultValue={actor} required />
              </label>
              <label>
                Reviewer approvals required
                <input name="quorum" type="number" min="1" max="5" defaultValue="1" required />
              </label>
              <label>
                Separate arbiter wallets, comma-separated
                <textarea name="arbiters" required />
              </label>
              <label>
                Matching arbitration votes required
                <input
                  name="arbiterQuorum"
                  type="number"
                  min="1"
                  max="5"
                  defaultValue="1"
                  required
                />
              </label>
              <label>
                Delegated funding budget per project/session, GNOT
                <input name="sessionCap" inputMode="decimal" defaultValue="0" required />
              </label>
              <p>
                Zero disables delegated funding. Ordinary Adena wallet calls are unaffected.
                Arbiters must be separate from the owner and reviewers.
              </p>
            </>
          )}
          {modal === 'milestone' && p && (
            <>
              <IssuePicker
                repositories={[p.Repository]}
                initialRepository={p.Repository}
                busy={busy}
                onChoose={chooseIssue}
              />
              <label>
                Public GitHub issue
                <input
                  value={issueUrl}
                  onChange={(e) => onIssueUrl(e.target.value)}
                  placeholder={`https://github.com/${p.Repository}/issues/123`}
                />
              </label>
              <button
                className="work-button subtle"
                type="button"
                disabled={busy || !issueUrl}
                onClick={() => chooseIssue(issueUrl)}
              >
                Import issue
              </button>
              {imported && (
                <p className="work-notice">
                  Imported #{imported.number} · {imported.title}
                </p>
              )}
              <label>
                Milestone title
                <input
                  name="title"
                  key={imported?.number}
                  defaultValue={imported?.title}
                  required
                  maxLength={100}
                />
              </label>
              <label>
                Acceptance criteria
                <textarea
                  name="deliverable"
                  required
                  maxLength={800}
                  placeholder="Define the relevant change and how reviewers will judge it."
                />
              </label>
              <label>
                Funding target, testnet GNOT
                <input name="target" inputMode="decimal" defaultValue="0.1" required />
              </label>
              {[
                ['workBy', 'Submit work by', 7],
                ['reviewBy', 'Review by', 10],
                ['resolveBy', 'Resolve and settle by', 14],
              ].map(([key, label, days]) => (
                <label key={String(key)}>
                  {label}
                  <input
                    name={String(key)}
                    type="datetime-local"
                    defaultValue={defaultDate(Number(days))}
                    required
                  />
                </label>
              ))}
              <p>
                Funding and applications close at the work deadline. Up to 16 backers can
                contribute. Up to 16 applicants can consent to these fixed terms.
              </p>
            </>
          )}
          {modal === 'fund' && t && (
            <>
              <p>
                Only {formatGnot((BigInt(t.Target) - BigInt(t.Funded)).toString())} GNOT remains.
                The contribution is credited to this wallet and refunds return to it. You cannot
                later receive this milestone's contributor payout.
              </p>
              <label>
                Testnet GNOT
                <input
                  name="amount"
                  defaultValue={formatGnot(
                    (BigInt(t.Target) - BigInt(t.Funded)).toString(),
                  ).replaceAll(',', '')}
                  inputMode="decimal"
                  required
                />
              </label>
            </>
          )}
          {modal === 'apply' && (
            <>
              <p>
                Your signed application accepts the published deliverable, deadlines and
                review/arbitration policy. The owner may assign you once funding is complete.
              </p>
              <label>
                Your approach
                <textarea name="pitch" maxLength={400} required />
              </label>
            </>
          )}
          {modal === 'submit' && (
            <>
              <p>
                Bagley reads the public PR and pins its exact head commit. Submitting a new revision
                clears prior reviewer votes.
              </p>
              <label>
                Public pull request
                <input
                  name="pull"
                  type="url"
                  placeholder={`https://github.com/${p?.Repository}/pull/123`}
                  required
                />
              </label>
            </>
          )}
          {modal === 'review' && t && (
            <>
              <p>Review revision {t.Revision}. Your decision applies to this commit:</p>
              <code className="work-hash">{t.Commit}</code>
              <label>
                Decision
                <select name="decision">
                  <option value="accept">Accept this revision</option>
                  <option value="changes">Request changes</option>
                </select>
              </label>
              <label>
                Review note
                <textarea name="note" maxLength={400} />
              </label>
              <p>
                A change request requires a reason. Approval attests your judgment of this code; it
                does not prove its quality automatically.
              </p>
            </>
          )}
          {modal === 'dispute' && (
            <>
              <p>
                This freezes ordinary review and settlement until the declared arbitration quorum
                agrees on an allocation, or the resolution deadline allows backer refunds.
              </p>
              <label>
                Dispute reason
                <textarea name="reason" maxLength={600} required />
              </label>
            </>
          )}
          {modal === 'resolve' && (
            <>
              <p>
                Vote for the contributor's share of each backing contribution. The remainder stays
                claimable by its backer. Matching votes must reach the declared quorum. Fractional
                ugnot stays with backers.
              </p>
              <label>
                Contributor allocation, basis points
                <input name="bps" type="number" min="0" max="10000" defaultValue="10000" required />
              </label>
              <label>
                Resolution rationale
                <textarea name="reason" maxLength={600} required />
              </label>
            </>
          )}
          {modal === 'rate' && (
            <>
              <label>
                Owner rating
                <select name="rating">
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} / 5
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Feedback
                <textarea name="note" maxLength={400} />
              </label>
              <p>
                Recorded once against paid work. Ratings are owner opinions, not a security or
                identity certification.
              </p>
            </>
          )}
          {modal === 'profile' && (
            <>
              <p>
                Your connected wallet owns this profile. Name and bio are self-declared; payment
                history is read from chain.
              </p>
              <label>
                Display name
                <input
                  name="name"
                  maxLength={60}
                  defaultValue={profile?.Address === actor ? profile.Name : ''}
                  required
                />
              </label>
              <label>
                Bio
                <textarea
                  name="bio"
                  maxLength={300}
                  defaultValue={profile?.Address === actor ? profile.Bio : ''}
                />
              </label>
            </>
          )}
          <button
            className="work-button primary"
            disabled={busy || (modal === 'milestone' && !imported)}
          >
            {busy ? 'Working…' : 'Review transaction in Adena'}
          </button>
        </form>
      )}
    </Modal>
  );
}
