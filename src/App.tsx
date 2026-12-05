import { lazy, Suspense, useEffect, useState } from 'react';
import HomePage from './components/HomePage';
import type { NetworkConfig } from './domain';
const Workspace = lazy(() => import('./Workspace'));
const MilestoneWorkspace = lazy(() => import('./milestones/MilestoneWorkspace'));
const PassportPage = lazy(() => import('./milestones/PassportPage'));
const WorkPage = lazy(() => import('./work/WorkPage'));
const fallback: NetworkConfig = {
  chainId: 'onyx-1',
  rpc: 'https://rpc.onyx.testnets.gno.land:443',
  web: 'https://onyx.testnets.gno.land',
  realm: '',
  deployed: false,
};
type Route = 'home' | 'live' | 'rehearsal' | 'milestones' | 'passport' | 'work';
function route(): Route {
  if (
    /^#\/work(?:\/(?:projects|tasks)\/[1-9]\d{0,14}|\/people\/g1[a-z0-9]{38}|\/verify)?$/.test(
      location.hash,
    )
  )
    return 'work';
  if (/^#\/passport(?:\/[1-9]\d{0,14})?$/.test(location.hash)) return 'passport';
  if (/^#\/milestones(?:\/[1-9]\d{0,14})?$/.test(location.hash)) return 'milestones';
  return ['#/agreements', '#/workspace'].includes(location.hash)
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
    fetch(`${import.meta.env.BASE_URL}deployment.json`, { signal: controller.signal })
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
    location.hash = next === 'live' ? '/work' : '/rehearsal';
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
      {page === 'work' ? (
        <WorkPage />
      ) : page === 'passport' ? (
        <PassportPage />
      ) : page === 'milestones' ? (
        <MilestoneWorkspace config={config} />
      ) : (
        <Workspace
          key={page}
          config={config}
          initialMode={page}
          onHome={() => {
            location.hash = '/';
          }}
        />
      )}
    </Suspense>
  );
}
