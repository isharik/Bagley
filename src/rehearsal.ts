import { digestTerms, requireAction, type Agreement, type TimelineEvent } from './domain';
export const PEOPLE = [
  {
    name: 'Alex Morgan',
    role: 'Sponsor',
    address: 'g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz',
    initials: 'AM',
  },
  {
    name: 'Jordan Lee',
    role: 'Project owner',
    address: 'g1nxvp3cc6cly9d8xj6a0ukgn8lf86pa2sszzczp',
    initials: 'JL',
  },
  {
    name: 'Sam Rivera',
    role: 'Community curator',
    address: 'g159xvrqxrcd5umkj48u02d60k3ngjepha7ll8lq',
    initials: 'SR',
  },
];
const KEY = 'bagley.rehearsal.v1';
export interface Rehearsal {
  agreements: Agreement[];
  events: TimelineEvent[];
}
export async function initialRehearsal(): Promise<Rehearsal> {
  const now = Date.now();
  const common = {
    sponsor: PEOPLE[0].address,
    contributor: PEOPLE[1].address,
    projectOwner: PEOPLE[1].address,
    curator: PEOPLE[2].address,
    role: 'maintainer',
    version: 1,
    digest: '',
    createdAt: now - 3600000,
    deadline: now + 7 * 86400000,
    cancelled: false,
    withdrawn: false,
  };
  const agreements: Agreement[] = [
    {
      ...common,
      id: '1',
      title: 'A shared home for open-source builders',
      description:
        'Fund the next release, welcome a maintainer, and publish the collaboration. Every part depends on the others.',
      project: 'commons-sdk',
      amount: '100000000',
      approvals: [PEOPLE[0].address, PEOPLE[1].address],
      funded: true,
      executed: false,
    },
    {
      ...common,
      id: '2',
      title: 'Community research fellowship',
      description: 'A research collective welcoming its next contributor.',
      project: 'field-notes',
      amount: '25000000',
      approvals: PEOPLE.map((p) => p.address),
      funded: false,
      executed: true,
      receiptHeight: 0,
    },
  ];
  for (const a of agreements) a.digest = await digestTerms(a);
  return {
    agreements,
    events: [
      {
        id: 'seed-1',
        agreementId: '1',
        kind: 'created',
        detail: 'Alex created the agreement.',
        at: now - 3600000,
      },
      {
        id: 'seed-2',
        agreementId: '1',
        kind: 'funded',
        detail: '100 GNOT of rehearsal funds reserved.',
        at: now - 3000000,
      },
      {
        id: 'seed-3',
        agreementId: '1',
        kind: 'approved',
        detail: 'Alex and Jordan approved these exact terms.',
        at: now - 2000000,
      },
    ],
  };
}
export function loadRehearsal(): Rehearsal | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return s && Array.isArray(s.agreements) && Array.isArray(s.events) ? s : null;
  } catch {
    return null;
  }
}
export function saveRehearsal(s: Rehearsal) {
  localStorage.setItem(KEY, JSON.stringify(s));
}
export function applyRehearsal(
  state: Rehearsal,
  id: string,
  actor: string,
  action: 'approve' | 'revoke' | 'fund' | 'execute' | 'cancel' | 'withdraw',
  failLastEffect = false,
): Rehearsal {
  const next = structuredClone(state);
  const a = next.agreements.find((a) => a.id === id);
  if (!a) throw new Error('Agreement not found.');
  requireAction(a, actor, action);
  if (action === 'approve') a.approvals.push(actor);
  if (action === 'revoke') a.approvals = a.approvals.filter((p) => p !== actor);
  if (action === 'fund') a.funded = true;
  if (action === 'cancel') a.cancelled = true;
  if (action === 'withdraw') {
    a.withdrawn = true;
    a.funded = false;
  }
  if (action === 'execute') {
    // Commit the cloned state only after every simulated effect succeeds.
    a.funded = false;
    a.executed = true;
    if (failLastEffect)
      throw new Error(
        'Rehearsal: publication rejected the last effect. No payment, role, or publication was committed.',
      );
  }
  const who = PEOPLE.find((p) => p.address === actor)?.name ?? 'Participant';
  next.events.push({
    id: crypto.randomUUID(),
    agreementId: id,
    kind: action,
    detail:
      action === 'execute'
        ? 'All three rehearsal effects committed together.'
        : `${who}: ${action === 'approve' ? 'approved these terms' : action === 'revoke' ? 'revoked their approval' : action === 'fund' ? 'reserved the exact deposit' : action === 'cancel' ? 'cancelled the agreement' : 'withdrew the refundable deposit'}.`,
    at: Date.now(),
  });
  return next;
}
