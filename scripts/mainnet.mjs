// Read-only preparation and command generation. No key access, signing or broadcast.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import {
  BUNDLE,
  DEPLOYER,
  MAINNET_RPC,
  ONYX_RPC,
  MAINNET_THREADS,
  prepareBundle,
  verifyBundle,
  deploymentArgs,
  rpc,
  query,
  metadata,
  hash,
} from './mainnet-lib.mjs';

const action = process.argv[2] ?? 'check';
if (!['prepare', 'check', 'next', 'activate'].includes(action))
  throw Error('Use prepare, check, next or activate.');
const manifest =
  action === 'prepare'
    ? await prepareBundle()
    : JSON.parse(await readFile(join(BUNDLE, 'manifest.json'), 'utf8'));
await verifyBundle(manifest);
if (action === 'prepare') {
  console.log(
    'Prepared isolated mainnet source bundle at ' + BUNDLE + '. Onyx sources are unchanged.',
  );
  process.exit(0);
}
const report = {
  checkedAt: new Date().toISOString(),
  deployer: DEPLOYER,
  chainId: 'gnoland-1',
  sourceBundleVerified: true,
  modules: [],
  dependencies: [],
  warnings: [],
  blockers: [],
};
console.log('Checking network identities...');
const [mainResult, onyxResult] = await Promise.allSettled([
  rpc(MAINNET_RPC, 'status'),
  process.argv.includes('--skip-onyx-rpc')
    ? Promise.reject(Error('Explicitly skipped unavailable Onyx RPC.'))
    : rpc(ONYX_RPC, 'status'),
]);
if (mainResult.status !== 'fulfilled') throw mainResult.reason;
const main = mainResult.value;
let onyx = onyxResult.status === 'fulfilled' ? onyxResult.value : undefined;
if (main.node_info.network !== 'gnoland-1' || (onyx && onyx.node_info.network !== 'onyx-1'))
  throw Error('Chain identity mismatch.');
report.onyxRPCAvailable = !!onyx;
if (!onyx)
  report.warnings.push(
    'Onyx public RPC is unavailable. Current Onyx source/liveness could not be rechecked; inspect prior source-verification.json and GPAS verdicts separately.',
  );
report.mainnetBlock = main.sync_info.latest_block_height;
report.toolchain = main.build_version;
report.codeSubmissionPolicy = JSON.parse(
  await query(MAINNET_RPC, 'params/vm:p:code_submission_policy'),
);
report.gasPrice = JSON.parse(await query(MAINNET_RPC, 'auth/gasprice'));
report.storagePrice = JSON.parse(await query(MAINNET_RPC, 'params/vm:p:storage_price'));
report.inertSubmissionCharge =
  JSON.parse(await query(MAINNET_RPC, 'params/vm:p:inert_submission_charge')) || '0ugnot';
if (report.gasPrice.gas !== '1000' || report.gasPrice.price !== '1ugnot')
  report.blockers.push('Gas price changed; recalculate fee envelopes before signing.');
if (!/^\d+ugnot$/.test(report.inertSubmissionCharge))
  throw Error('Unrecognized submission charge.');
report.balance = JSON.parse(await query(MAINNET_RPC, 'bank/balances/' + DEPLOYER));
report.minimumCeilingReserveUgnot = manifest.modules
  .reduce((sum, m) => sum + BigInt(m.maxDepositUgnot) + BigInt(m.gasFeeUgnot), 0n)
  .toString();
report.warnings.push(
  'Reserve is the sum of explicit fee/storage ceilings for all modules, not an estimated actual charge; user workflows need additional gas/storage funding.',
);

let localProof;
try {
  localProof = JSON.parse(await readFile(join(BUNDLE, 'rehearsal.json'), 'utf8'));
} catch {}
report.localRehearsalVerified =
  !!localProof &&
  localProof.mainnetTransactions === false &&
  localProof.checks >= 65 &&
  localProof.sourceManifestSHA256 === hash(await readFile(join(BUNDLE, 'manifest.json')));
if (!report.localRehearsalVerified)
  report.blockers.push('Run the isolated mainnet-source workflow rehearsal for this exact bundle.');
let dependencyLock;
try {
  dependencyLock = JSON.parse(
    await readFile('docs/evidence/mainnet-threads-source-hashes.json', 'utf8'),
  );
} catch {
  report.blockers.push('Mainnet Threads source lock has not been prepared.');
}
console.log('Checking pinned mainnet dependency sources...');
const locked = Object.entries(dependencyLock ?? {});
for (let start = 0; start < locked.length; start += 4) {
  await Promise.all(
    locked.slice(start, start + 4).map(async ([path, expected]) => {
      const source = await query(MAINNET_RPC, 'vm/qfile', path);
      if (hash(source) !== expected)
        report.blockers.push('External dependency source changed: ' + path);
    }),
  );
}
const dep = await metadata(MAINNET_RPC, MAINNET_THREADS);
report.dependencies.push(dep);
if (dep.status !== 'live' || dep.pending)
  report.blockers.push('Mainnet Threads is not unambiguously live.');
for (const module of manifest.modules) {
  console.log('Checking source, activation and GPAS: ' + module.path);
  const [state, prior] = await Promise.all([
    metadata(MAINNET_RPC, module.path),
    onyx
      ? metadata(ONYX_RPC, module.path).catch((error) => {
          onyx = undefined;
          report.onyxRPCAvailable = false;
          report.warnings.push(error.message);
          return { path: module.path, status: 'unavailable' };
        })
      : Promise.resolve({ path: module.path, status: 'unavailable' }),
  ]);
  const entry = {
    path: module.path,
    mainnet: state,
    onyx: prior,
    onyxSourcesMatch: onyx ? true : null,
  };
  for (const file of module.files) {
    if (file.name === 'gnomod.toml') continue;
    if (onyx) {
      try {
        if (
          hash(await query(ONYX_RPC, 'vm/qfile', module.path + '/' + file.name)) !==
          file.originalSHA256
        )
          entry.onyxSourcesMatch = false;
      } catch (error) {
        onyx = undefined;
        report.onyxRPCAvailable = false;
        entry.onyxSourcesMatch = null;
        report.warnings.push(error.message);
      }
    }
    if (
      state.status === 'live' &&
      hash(await query(MAINNET_RPC, 'vm/qfile', module.path + '/' + file.name)) !== file.sha256
    )
      report.blockers.push('Live mainnet source differs: ' + module.path);
  }
  if (onyx && (prior.status !== 'live' || !entry.onyxSourcesMatch))
    report.blockers.push('Onyx baseline is not live and byte-matched: ' + module.path);
  if (state.status === 'inert' || state.pending)
    report.blockers.push('Await GPAS activation; do not resubmit: ' + module.path);
  const html = await fetch(
    'https://gpas.onyx.testnets.gno.land/?path=' + encodeURIComponent(module.path),
    { signal: AbortSignal.timeout(15000), redirect: 'error' },
  )
    .then((r) => {
      if (!r.ok) throw Error('GPAS HTTP ' + r.status);
      return r.text();
    })
    .catch(() => '');
  entry.gpas = {
    passed: /<td>passed<\/td>/.test(html),
    checkerDegraded: /class="mode degraded"/.test(html),
    url: 'https://gpas.onyx.testnets.gno.land/?path=' + encodeURIComponent(module.path),
  };
  report.modules.push(entry);
}
report.minimumCeilingReserveUgnot = manifest.modules
  .reduce(
    (sum, m, i) =>
      sum +
      (report.modules[i].mainnet.status === 'absent'
        ? BigInt(m.maxDepositUgnot) +
          BigInt(m.gasFeeUgnot) +
          BigInt(report.inertSubmissionCharge.replace('ugnot', ''))
        : 0n),
    0n,
  )
  .toString();
const balance = /^\d+ugnot$/.test(report.balance || '')
  ? BigInt(report.balance.replace('ugnot', ''))
  : 0n;
if (balance < BigInt(report.minimumCeilingReserveUgnot))
  report.blockers.push('Deployment address does not yet cover the configured deployment reserve.');
report.allMainnetModulesLive = report.modules.every(
  (m) => m.mainnet.status === 'live' && !m.mainnet.pending,
);
report.warnings.push(
  'No organizer scoring or eligibility decision is inferred from GPAS or wallet balance.',
);
await mkdir('docs/evidence', { recursive: true });
await writeFile('docs/evidence/mainnet-preflight.json', JSON.stringify(report, null, 2) + '\n');
await writeFile(join(BUNDLE, 'preflight.json'), JSON.stringify(report, null, 2) + '\n');
console.log(
  JSON.stringify(
    {
      block: report.mainnetBlock,
      balance: report.balance || '0ugnot',
      reserveCeiling: report.minimumCeilingReserveUgnot + 'ugnot',
      onyxLive: report.modules.filter((m) => m.onyx.status === 'live').length,
      gpasPassed: report.modules.filter((m) => m.gpas.passed).length,
      mainnetLive: report.allMainnetModulesLive,
      blockers: report.blockers,
    },
    null,
    2,
  ),
);
if (action === 'activate') {
  if (!report.allMainnetModulesLive || report.blockers.length)
    throw Error(
      'Every package must be activated and byte-verified before enabling mainnet agreements.',
    );
  const c = JSON.parse(await readFile('public/mainnet-deployment.json', 'utf8'));
  await writeFile(
    'public/mainnet-deployment.json',
    JSON.stringify({ ...c, deployed: true, verifiedAt: report.checkedAt }, null, 2) + '\n',
  );
  console.log(
    'Mainnet configuration verified. Keep the public default on Onyx until the live workflow has also been verified.',
  );
}
if (action === 'next') {
  if (report.blockers.length)
    throw Error('Resolve the preflight blockers before generating a deployment command.');
  const next = manifest.modules.find((_, i) => report.modules[i].mainnet.status === 'absent');
  if (!next)
    console.log(
      'All modules are live. Perform mainnet workflow verification before switching the public default.',
    );
  else {
    const args = deploymentArgs(next, {
      simulate: !process.argv.includes('--publish'),
      home: process.env.BAGLEY_KEY_HOME,
      key: process.env.BAGLEY_SPONSOR ?? 'bagley-sponsor',
    });
    console.log(
      JSON.stringify(
        {
          note: 'Review and run with the confirmed deployer key; this tool does not execute this command. Recheck GPAS/live state after each package.',
          binary: process.env.GNOKEY_BIN ?? 'gnokey',
          args,
        },
        null,
        2,
      ),
    );
  }
}
