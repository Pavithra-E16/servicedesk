import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { APP_NAME } from '../constants';
import { useAppDispatch } from '../store';
import { reloadSession } from '../store/slices/authSlice';
import { ErrorBoundary } from './ErrorBoundary';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

const isNarrow = () => window.matchMedia('(max-width: 900px)').matches;

export function MainLayout() {
  const [drawer, setDrawer] = useState(false);
  const [narrow, setNarrow] = useState(isNarrow);
  const { pathname } = useLocation();
  const dispatch = useAppDispatch();
  // Role permissions can change on the server while someone is signed in, so re-read them when the tab is used again.
  useEffect(() => {
    let last = Date.now();
    const refresh = () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < 60_000) return;
      last = Date.now();
      void dispatch(reloadSession());
    };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => { document.removeEventListener('visibilitychange', refresh); window.removeEventListener('focus', refresh); };
  }, [dispatch]);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => setNarrow(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    setDrawer(false);
    document.documentElement.scrollTop = 0;
  }, [pathname]);
  return (
    <div className="layout">
      <Topbar onToggle={narrow ? () => setDrawer((o) => !o) : undefined} />
      <Sidebar open={drawer} onNavigate={() => setDrawer(false)} />
      {drawer && <div className="drawer-backdrop" onClick={() => setDrawer(false)} />}
      <div className="layout-main">
        <main className="content">
          <ErrorBoundary key={pathname}><Outlet /></ErrorBoundary>
        </main>
        <footer className="app-footer">{APP_NAME} v{__APP_VERSION__} · © {new Date().getFullYear()} Sconex</footer>
      </div>
    </div>
  );
}
