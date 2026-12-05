import { query, rpc } from '../client';
import type { NetworkConfig } from '../domain';
import { WORK_REALM, profileFrom, verifyProject, verifyTask, type WorkProject } from './model';
export const network: NetworkConfig = {
  chainId: 'onyx-1',
  rpc: 'https://rpc.onyx.testnets.gno.land:443',
  web: 'https://onyx.testnets.gno.land',
  realm: WORK_REALM,
  deployed: true,
};
export const read = async (expression: string, signal?: AbortSignal) =>
  JSON.parse(await query(network, WORK_REALM + '.' + expression, signal));
export async function checkNetwork(signal?: AbortSignal) {
  const status = await rpc(network, 'status', {}, signal);
  if (status.node_info?.network !== network.chainId)
    throw Error('The RPC returned a different network.');
}
export async function project(id: number, signal?: AbortSignal) {
  if (!Number.isSafeInteger(id) || id < 1) throw Error('Invalid project.');
  return verifyProject(await read(`ProjectJSON(${id})`, signal));
}
export async function task(id: number, known?: WorkProject, signal?: AbortSignal) {
  if (!Number.isSafeInteger(id) || id < 1) throw Error('Invalid milestone.');
  const raw = await read(`GetJSON(${id})`, signal);
  if (!Number.isSafeInteger(raw?.Project) || raw.Project < 1)
    throw Error('Invalid project reference.');
  const p = known && known.ID === raw.Project ? known : await project(raw.Project, signal);
  return { task: await verifyTask(raw, p), project: p };
}
export async function profile(address: string, signal?: AbortSignal) {
  const { validAddress } = await import('../domain');
  if (!validAddress(address)) throw Error('Invalid profile address.');
  return profileFrom(await read(`ProfileJSON(address(${JSON.stringify(address)}))`, signal));
}
