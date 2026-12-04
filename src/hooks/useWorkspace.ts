import { useCallback, useEffect, useRef, useState } from 'react';
import {
  approvalCalls,
  applicationPath,
  connectWallet,
  listAgreements,
  rpc,
  transact,
  type Call,
  type ChainAgreement,
} from '../client';
import { assertTerms, digestTerms, parseGnot, type Agreement, type NetworkConfig } from '../domain';
import {
  applyRehearsal,
  initialRehearsal,
  loadRehearsal,
  PEOPLE,
  saveRehearsal,
  type Rehearsal,
} from '../rehearsal';
export type Mode = 'live' | 'rehearsal';
export type Action = 'approve' | 'revoke' | 'fund' | 'execute' | 'cancel' | 'withdraw';
export function useWorkspace(config: NetworkConfig, mode: Mode) {
  const [chain, setChain] = useState<Agreement[]>([]);
  const [rehearsal, setRehearsal] = useState<Rehearsal>({ agreements: [], events: [] });
  const [actor, setActor] = useState(PEOPLE[0].address);
  const [wallet, setWallet] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [loading, setLoading] = useState(false);
  const [block, setBlock] = useState('');
  const [more, setMore] = useState(false);
  const pending = useRef(false);
  const refreshGeneration = useRef(0);
  const agreements = mode === 'live' ? chain : rehearsal.agreements;
  const me = mode === 'live' ? wallet : actor;
  useEffect(() => {
    let active = true;
    (async () => loadRehearsal() ?? (await initialRehearsal()))()
      .then((s) => {
        if (active) setRehearsal(s);
      })
      .catch((e) => setError(e.message));
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (rehearsal.agreements.length)
      try {
        saveRehearsal(rehearsal);
      } catch {
        setNotice(
          'Browser storage is unavailable. Rehearsal changes will last only for this visit.',
        );
      }
  }, [rehearsal]);
  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      const generation = ++refreshGeneration.current;
      setLoading(true);
      try {
        const [list, status] = await Promise.all([
          listAgreements(config, 0, signal),
          rpc(config, 'status', {}, signal),
        ]);
        if (signal?.aborted || generation !== refreshGeneration.current) return;
        if (status.node_info.network !== config.chainId)
          throw new Error('The RPC is serving a different chain. Signing is blocked.');
        setChain(list);
        setBlock(status.sync_info.latest_block_height);
        setMore(list.length === 20);
      } finally {
        if (generation === refreshGeneration.current) setLoading(false);
      }
    },
    [config],
  );
  useEffect(() => {
    if (mode !== 'live') return;
    const controller = new AbortController();
    const update = () => {
      void refresh(controller.signal).catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    };
    update();
    const timer = setInterval(() => {
      if (!document.hidden && !pending.current) update();
    }, 20000);
    return () => {
      controller.abort();
      clearInterval(timer);
      refreshGeneration.current++;
    };
  }, [mode, refresh]);
  async function run(label: string, work: () => Promise<void>) {
    if (pending.current) return false;
    pending.current = true;
    setBusy(label);
    setError('');
    setNotice('');
    try {
      await work();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      pending.current = false;
      setBusy('');
    }
  }
  async function sign(calls: Call[]) {
    if (!wallet) throw new Error('Connect your Adena wallet first.');
    const hash = await transact(config, wallet, calls);
    setNotice(`Transaction submitted${hash ? ': ' + hash : ''}. Reading confirmed state…`);
    await refresh();
  }
  async function connect() {
    await run('Connecting wallet', async () => {
      setWallet(await connectWallet(config));
    });
  }
  async function act(a: Agreement, action: Action, fail = false) {
    return run(action, async () => {
      if (mode === 'rehearsal') {
        setRehearsal(applyRehearsal(rehearsal, a.id, actor, action, fail));
        setNotice(
          action === 'execute'
            ? 'All rehearsal effects committed together. No blockchain transaction was sent.'
            : 'Rehearsal updated. No blockchain transaction was sent.',
        );
        return;
      }
      let calls: Call[] = [];
      if (action === 'approve') calls = approvalCalls(config, a as ChainAgreement, wallet);
      if (action === 'revoke') calls = [{ path: config.realm, func: 'Revoke', args: [a.id] }];
      if (action === 'fund')
        calls = [
          {
            path: applicationPath(config, 'escrow'),
            func: 'Deposit',
            args: [a.digest, a.contributor, a.amount, String(a.deadline), config.realm],
            send: a.amount + 'ugnot',
          },
        ];
      if (action === 'execute')
        calls = [{ path: config.realm, func: 'Execute', args: [a.id, a.digest] }];
      if (action === 'cancel') calls = [{ path: config.realm, func: 'Cancel', args: [a.id] }];
      if (action === 'withdraw')
        calls = [{ path: applicationPath(config, 'escrow'), func: 'Withdraw', args: [a.digest] }];
      await sign(calls);
    });
  }
  async function create(data: FormData): Promise<string | undefined> {
    let created: string | undefined;
    const ok = await run('Creating agreement', async () => {
      const value = (key: string) => String(data.get(key) ?? '').trim();
      const input = {
        title: value('title'),
        description: value('description'),
        sponsor: me,
        contributor: value('contributor'),
        projectOwner: value('owner'),
        curator: value('curator'),
        project: value('project'),
        role: value('role'),
        amount: parseGnot(value('amount')).toString(),
        deadline: new Date(value('deadline')).getTime(),
      };
      assertTerms(input);
      if (mode === 'rehearsal') {
        const id = String(Math.max(0, ...agreements.map((a) => Number(a.id))) + 1);
        const a: Agreement = {
          ...input,
          id,
          version: 1,
          digest: '',
          createdAt: Date.now(),
          approvals: [],
          funded: false,
          executed: false,
          cancelled: false,
          withdrawn: false,
        };
        a.digest = await digestTerms(a);
        setRehearsal({
          ...rehearsal,
          agreements: [a, ...agreements],
          events: [
            ...rehearsal.events,
            {
              id: crypto.randomUUID(),
              agreementId: id,
              kind: 'created',
              detail: 'A new rehearsal agreement was created.',
              at: Date.now(),
            },
          ],
        });
        created = id;
        setNotice('Rehearsal agreement created.');
      } else
        await sign([
          {
            path: config.realm,
            func: 'Create',
            args: [
              input.title,
              input.description,
              input.contributor,
              input.projectOwner,
              input.curator,
              input.project,
              input.role,
              input.amount,
              String(input.deadline),
            ],
          },
        ]);
    });
    return ok ? (created ?? '') : undefined;
  }
  async function revise(a: Agreement, data: FormData) {
    return run('Revising terms', async () => {
      if (me !== a.sponsor || a.funded)
        throw new Error(
          'Only the sponsor can revise unfunded terms. Cancel and refund funded terms first.',
        );
      const title = String(data.get('title')).trim(),
        description = String(data.get('description')).trim(),
        role = String(data.get('role')),
        amount = parseGnot(String(data.get('amount'))).toString(),
        deadline = new Date(String(data.get('deadline'))).getTime();
      assertTerms({ ...a, title, description, role, amount, deadline });
      if (mode === 'rehearsal') {
        const revised = {
          ...a,
          title,
          description,
          role,
          amount,
          deadline,
          version: a.version + 1,
          approvals: [],
        };
        revised.digest = await digestTerms(revised);
        setRehearsal({
          ...rehearsal,
          agreements: agreements.map((x) => (x.id === a.id ? revised : x)),
        });
        setNotice('New version created. Every participant must approve again.');
      } else
        await sign([
          {
            path: config.realm,
            func: 'Revise',
            args: [a.id, title, description, role, amount, String(deadline)],
          },
        ]);
    });
  }
  async function register(project: string) {
    return run('Registering project', async () => {
      if (!/^[a-z][a-z0-9_-]{2,39}$/.test(project))
        throw new Error('Use a project ID of 3–40 lowercase characters.');
      if (mode === 'rehearsal') {
        setNotice(
          'Rehearsal projects are defined with their agreement. On Onyx the named owner registers first.',
        );
        return;
      }
      await sign([
        { path: applicationPath(config, 'roles'), func: 'RegisterProject', args: [project] },
      ]);
    });
  }
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice('Copied to clipboard.');
    } catch {
      setError('Clipboard unavailable. Select and copy the displayed text.');
    }
  }
  async function loadMore() {
    await run('Loading agreements', async () => {
      const next = await listAgreements(config, chain.length);
      setChain([...chain, ...next]);
      setMore(next.length === 20);
    });
  }
  return {
    agreements,
    rehearsal,
    actor,
    setActor,
    wallet,
    setWallet,
    me,
    error,
    setError,
    notice,
    setNotice,
    busy,
    loading,
    block,
    more,
    refresh,
    connect,
    act,
    create,
    revise,
    register,
    copy,
    loadMore,
  };
}
export type WorkspaceController = ReturnType<typeof useWorkspace>;
