import profiles from '../public/networks.json';

export type NetworkName = keyof typeof profiles;
export function chooseNetwork(search: string, fallback: string = 'onyx'): NetworkName {
  const requested = new URLSearchParams(search).get('network') ?? fallback;
  if (requested !== 'onyx' && requested !== 'mainnet') throw Error('Unsupported Bagley network.');
  return requested;
}
const initialSelection = (() => {
  try {
    return {
      name: chooseNetwork(
        typeof location === 'undefined' ? '' : location.search,
        import.meta.env.VITE_BAGLEY_NETWORK || 'onyx',
      ),
      error: '',
    };
  } catch {
    return {
      name: 'onyx' as NetworkName,
      error:
        'This link specifies an unsupported blockchain network. Choose a supported network before opening the workspace.',
    };
  }
})();
export const networkName = initialSelection.name;
export const networkError = initialSelection.error;
export const selectedNetwork = Object.freeze(profiles[networkName]);
export const isMainnet = networkName === 'mainnet';
export const DEPLOYER = 'g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz';
export const COORDINATOR_REALM = `gno.land/r/${DEPLOYER}/bagley/coordinator/v3`;
export function switchNetwork(name: NetworkName) {
  const url = new URL(location.href);
  url.searchParams.set('network', name);
  // IDs, connected-wallet state and open forms belong to a single chain.
  url.hash = '/work';
  location.assign(url.href);
}
