import { networkName, switchNetwork, type NetworkName } from '../networks';
import './network-selector.css';

export function NetworkSelector() {
  return (
    <label className="work-network-select">
      <span className="sr-only">Blockchain network</span>
      <select
        aria-label="Blockchain network"
        value={networkName}
        onChange={(event) => switchNetwork(event.target.value as NetworkName)}
      >
        <option value="onyx">Onyx testnet</option>
        <option value="mainnet">Gno mainnet</option>
      </select>
    </label>
  );
}
