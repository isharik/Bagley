import { lazy, Suspense, useEffect, useState } from 'react';
import HomePage from './components/HomePage';
import type { NetworkConfig } from './domain';
const Workspace = lazy(() => import('./Workspace'));
const fallback: NetworkConfig = {
  chainId: 'onyx-1',
  rpc: 'https://rpc.onyx.testnets.gno.land:443',
  web: 'https://onyx.testnets.gno.land',
  realm: '',
  deployed: false,
};
type Route = 'home' | 'live' | 'rehearsal';
function route(): Route {
  return location.hash === '#/workspace'
    ? 'live'
    : location.hash === '#/rehearsal'
      ? 'rehearsal'
      : 'home';
}
export default function App() {
  const [config, setConfig] = useState(fallback);
  const [loaded, setLoaded] = useState(false);
  const [page, setPage] = useState<Route>(route);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/deployment.json', { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error('Missing deployment configuration');
        return r.json();
      })
      .then((c) => {
        if (
          c.chainId !== 'onyx-1' ||
          c.rpc !== 'https://rpc.onyx.testnets.gno.land:443' ||
          !/^gno\.land\/r\/g1[a-z0-9]{38}\/bagley\/coordinator\/v[1-9]\d*$/.test(c.realm)
        )
          throw new Error('Invalid deployment configuration');
        setConfig(c);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const navigate = () => {
      setPage(route());
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  function open(next: 'live' | 'rehearsal') {
    location.hash = next === 'live' ? '/workspace' : '/rehearsal';
  }
  if (page === 'home') return <HomePage config={config} onOpen={open} />;
  if (!loaded)
    return (
      <div className="app-loading" role="status">
        Loading Bagley…
      </div>
    );
  return (
    <Suspense
      fallback={
        <div className="app-loading" role="status">
          Opening your workspace…
        </div>
      }
    >
      <Workspace
        key={page}
        config={config}
        initialMode={page}
        onHome={() => {
          location.hash = '/';
        }}
      />
    </Suspense>
  );
}
