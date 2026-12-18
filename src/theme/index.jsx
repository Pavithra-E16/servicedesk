// Interface preferences: light or dark theme, and whether the sidebar is collapsed.
import { createContext, useContext, useEffect, useState } from 'react';

const Preferences = createContext({ mode: 'light', toggle: () => {}, collapsed: false, setCollapsed: () => {} });
export const useColorMode = () => useContext(Preferences);

export function AppTheme({ children }) {
  const [mode, setMode] = useState(() => (localStorage.getItem('sd.theme') === 'dark' ? 'dark' : 'light'));
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sd.sidebar') === 'collapsed');
  useEffect(() => {
    document.documentElement.dataset.theme = mode;
    localStorage.setItem('sd.theme', mode);
  }, [mode]);
  useEffect(() => localStorage.setItem('sd.sidebar', collapsed ? 'collapsed' : 'open'), [collapsed]);
  const toggle = () => setMode((m) => (m === 'light' ? 'dark' : 'light'));
  return <Preferences.Provider value={{ mode, toggle, collapsed, setCollapsed }}>{children}</Preferences.Provider>;
}
