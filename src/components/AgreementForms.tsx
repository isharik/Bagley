import type { FormEvent } from 'react';
import { Check, LockKeyhole } from 'lucide-react';
import { formatGnot, shortAddress, type Agreement } from '../domain';
import type { Mode, WorkspaceController } from '../hooks/useWorkspace';
import { PEOPLE } from '../rehearsal';
import { Modal } from './ui';
export type FormKind = 'create' | 'register' | 'review' | 'revise' | 'cancel';
interface Props {
  kind: FormKind;
  agreement?: Agreement;
  controller: WorkspaceController;
  mode: Mode;
  onClose: () => void;
  onCreated: (id: string) => void;
}
function localDate(n: number) {
  const d = new Date(n);
  return new Date(n - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
export function AgreementForms({
  kind,
  agreement: a,
  controller: c,
  mode,
  onClose,
  onCreated,
}: Props) {
  const titles = {
    create: 'Create an agreement',
    register: 'Register a project',
    review: 'Review your commitment',
    revise: 'Revise the agreement',
    cancel: 'Cancel this agreement?',
  };
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (kind === 'create') {
      const id = await c.create(data);
      if (id !== undefined) {
        if (id) onCreated(id);
        onClose();
      }
    } else if (kind === 'revise' && a) {
      if (await c.revise(a, data)) onClose();
    } else if (kind === 'register' && (await c.register(String(data.get('project')).trim())))
      onClose();
  }
  return (
    <Modal title={titles[kind]} error={c.error} onClose={onClose}>
      {(kind === 'create' || kind === 'revise') && (
        <form onSubmit={submit} className="agreement-form">
          <p className="form-intro">
            {kind === 'revise'
              ? 'A revision invalidates every existing approval.'
              : 'Three independent approvals. One exact set of terms.'}
          </p>
          <label>
            Agreement title
            <input
              name="title"
              required
              maxLength={80}
              placeholder="What will you build together?"
              defaultValue={kind === 'revise' ? a?.title : ''}
            />
          </label>
          <label>
            Description
            <textarea
              name="description"
              maxLength={500}
              rows={2}
              placeholder="Describe the shared outcome."
              defaultValue={kind === 'revise' ? a?.description : ''}
            />
          </label>
          {kind === 'create' && (
            <>
              <div className="form-grid">
                <label>
                  Project ID
                  <input
                    name="project"
                    required
                    maxLength={40}
                    placeholder="commons-sdk"
                    defaultValue={mode === 'rehearsal' ? 'commons-sdk' : ''}
                  />
                </label>
                <label>
                  Contributor address
                  <input
                    name="contributor"
                    required
                    placeholder="g1…"
                    defaultValue={mode === 'rehearsal' ? PEOPLE[1].address : ''}
                  />
                </label>
              </div>
              <label>
                Project owner address
                <input
                  name="owner"
                  required
                  placeholder="g1…"
                  defaultValue={mode === 'rehearsal' ? PEOPLE[1].address : ''}
                />
              </label>
              <label>
                Community curator address
                <input
                  name="curator"
                  required
                  placeholder="g1…"
                  defaultValue={mode === 'rehearsal' ? PEOPLE[2].address : ''}
                />
              </label>
            </>
          )}
          <div className="form-grid">
            <label>
              Funding amount · GNOT
              <input
                name="amount"
                inputMode="decimal"
                required
                defaultValue={
                  kind === 'revise' && a ? formatGnot(a.amount).replaceAll(',', '') : '100'
                }
              />
            </label>
            <label>
              Project role
              <select name="role" defaultValue={kind === 'revise' ? a?.role : 'maintainer'}>
                <option value="maintainer">Maintainer</option>
                <option value="reviewer">Reviewer</option>
                <option value="member">Member</option>
              </select>
            </label>
          </div>
          <label>
            Approval expiry · your local time
            <input
              name="deadline"
              type="datetime-local"
              required
              min={localDate(Date.now() + 60000)}
              max={localDate(Date.now() + 30 * 86400000)}
              defaultValue={localDate(
                kind === 'revise' && a ? a.deadline : Date.now() + 7 * 86400000,
              )}
            />
          </label>
          <div className="form-notice">
            <LockKeyhole size={16} />
            <span>
              {mode === 'rehearsal'
                ? 'Local rehearsal. No transaction will be sent.'
                : 'Your wallet is the sponsor. The named owner must register the project first.'}
            </span>
          </div>
          <div className="modal-footer">
            <button type="button" className="button" onClick={onClose}>
              Cancel
            </button>
            <button className="button primary" disabled={!!c.busy}>
              {c.busy || (kind === 'revise' ? 'Save new version' : 'Create agreement')}
            </button>
          </div>
        </form>
      )}
      {kind === 'register' && (
        <form onSubmit={submit} className="agreement-form">
          <p className="form-intro">
            The signing wallet becomes the project owner. Use this exact ID when creating an
            agreement.
          </p>
          <label>
            Project ID
            <input
              name="project"
              pattern="[a-z][a-z0-9_-]{2,39}"
              maxLength={40}
              required
              placeholder="commons-sdk"
            />
          </label>
          <div className="modal-footer">
            <button type="button" className="button" onClick={onClose}>
              Cancel
            </button>
            <button className="button primary" disabled={!!c.busy}>
              {c.busy || 'Register project'}
            </button>
          </div>
        </form>
      )}
      {kind === 'review' && a && (
        <div className="review-body">
          <p>
            You are approving <strong>version {a.version}</strong> of “{a.title}”.
          </p>
          <div className="review-effect">
            <Check size={16} />
            <span>
              Release <strong>{formatGnot(a.amount)} GNOT</strong> to {shortAddress(a.contributor)}.
            </span>
          </div>
          <div className="review-effect">
            <Check size={16} />
            <span>
              Grant <strong>{a.role}</strong> access in {a.project}.
            </span>
          </div>
          <div className="review-effect">
            <Check size={16} />
            <span>Publish the collaboration with curator consent.</span>
          </div>
          <p className="muted">
            All effects must succeed together before {new Date(a.deadline).toLocaleString()}. You
            can revoke before execution.
          </p>
          <code className="review-hash">{a.digest}</code>
          <div className="modal-footer">
            <button className="button" onClick={onClose}>
              Go back
            </button>
            <button
              className="button primary"
              disabled={!!c.busy}
              onClick={async () => {
                if (await c.act(a, 'approve')) onClose();
              }}
            >
              {c.busy
                ? 'Waiting…'
                : mode === 'rehearsal'
                  ? 'Approve in rehearsal'
                  : 'Approve exact terms'}
            </button>
          </div>
        </div>
      )}
      {kind === 'cancel' && a && (
        <div className="review-body">
          <p>
            Execution will be blocked.{' '}
            {a.funded
              ? 'The deposit becomes withdrawable in a separate transaction.'
              : 'No deposit is reserved.'}{' '}
            This cannot be undone.
          </p>
          <div className="modal-footer">
            <button className="button" onClick={onClose}>
              Keep agreement
            </button>
            <button
              className="button danger"
              disabled={!!c.busy}
              onClick={async () => {
                if (await c.act(a, 'cancel')) onClose();
              }}
            >
              Cancel agreement
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
