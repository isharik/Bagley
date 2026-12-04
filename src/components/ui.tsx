import { useEffect, useRef, type ReactNode } from 'react';
import { AlertCircle, Check, CheckCheck, Clock3, X } from 'lucide-react';
import { statusOf, type Agreement } from '../domain';
import { PEOPLE } from '../rehearsal';
export const STATUS_LABELS = {
  open: 'Awaiting approvals',
  ready: 'Ready to execute',
  executed: 'Executed',
  cancelled: 'Cancelled',
  expired: 'Expired',
  draft: 'Draft',
};
export function Status({ agreement }: { agreement: Agreement }) {
  const status = statusOf(agreement);
  return (
    <span className={`status ${status}`}>
      {status === 'executed' ? (
        <CheckCheck size={13} />
      ) : status === 'ready' ? (
        <Check size={13} />
      ) : status === 'expired' ? (
        <Clock3 size={13} />
      ) : (
        <span className="status-dot" />
      )}
      {STATUS_LABELS[status]}
    </span>
  );
}
export function Avatar({ address, small = false }: { address: string; small?: boolean }) {
  const index = PEOPLE.findIndex((p) => p.address === address);
  return (
    <span title={address} className={`avatar ${small ? 'small' : ''} color-${Math.max(index, 0)}`}>
      {index < 0 ? address.slice(2, 4).toUpperCase() : PEOPLE[index].initials}
    </span>
  );
}
export function Modal({
  title,
  error,
  onClose,
  children,
}: {
  title: string;
  error?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    return () => ref.current?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-label={title}
      onCancel={onClose}
      onClick={(e) => {
        if (e.currentTarget === e.target) onClose();
      }}
    >
      <div className="modal-heading">
        <h2>{title}</h2>
        <button className="icon-button" onClick={onClose} aria-label="Close dialog">
          <X size={20} />
        </button>
      </div>
      {error && (
        <div className="dialog-error" role="alert">
          <AlertCircle size={17} />
          {error}
        </div>
      )}
      {children}
    </dialog>
  );
}
