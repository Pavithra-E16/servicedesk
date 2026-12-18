import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { visibleMenu } from '../config/menu';
import { usePermissions } from '../hooks/useProject';
import { useAppSelector } from '../store';
import { SidebarIcon } from './SidebarIcon';

// Lists whose "new" page should leave the menu item highlighted.
const KEEPS_ACTIVE = /\/(incidents|problems|enhancements)$|^\/admin\/(users|roles)$/;

/** The main menu that holds the current page, preferring the closest path. */
function groupOf(menu, pathname) {
  const matches = menu
    // Top-level pages take part too, so "/projects/1/dashboard" is not claimed by Administration's "/projects".
    .flatMap((g) => (g.items ? g.items.map((i) => ({ group: g.label, path: i.path })) : [{ group: null, path: g.path }]))
    .filter((m) => pathname === m.path || pathname.startsWith(`${m.path}/`))
    .sort((a, b) => b.path.length - a.path.length);
  return matches[0]?.group ?? null;
}

/**
 * Icon rail: each entry is an icon with its name underneath. A group opens a full-height
 * panel of its pages beside the rail. The previous full-width, expandable sidebar is kept
 * commented out at the bottom of this file.
 */
export function Sidebar({ open, onNavigate }) {
  const { granted } = usePermissions();
  const selectedId = useAppSelector((s) => s.project.selectedId);
  const { pathname } = useLocation();
  const menu = visibleMenu(granted, selectedId);
  const current = groupOf(menu, pathname);
  // { label } of the group whose side panel is open.
  const [flyout, setFlyout] = useState(null);
  useEffect(() => setFlyout(null), [pathname]);
  useEffect(() => {
    if (!flyout) return undefined;
    const close = (e) => { if (!e.target.closest('.rail-flyout, .rail-group')) setFlyout(null); };
    const esc = (e) => e.key === 'Escape' && setFlyout(null);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [flyout]);

  const openGroup = (entry) => {
    if (flyout?.label === entry.label) { setFlyout(null); return; }
    setFlyout({ label: entry.label });
  };
  const opened = menu.find((e) => e.label === flyout?.label);

  return (
    <aside className={`sidebar ${open ? 'is-open' : ''}`}>
      <nav aria-label="Main" className="sidebar-nav">
        {menu.map((entry) => {
          if (!entry.items) {
            return (
              <NavLink key={entry.label} to={entry.path} end={!KEEPS_ACTIVE.test(entry.path)} className="rail-item" onClick={onNavigate}>
                <span className="rail-icon"><SidebarIcon name={entry.icon} size={20} /></span>
                <span className="rail-label">{entry.label}</span>
              </NavLink>
            );
          }
          const isOpen = flyout?.label === entry.label;
          return (
            <div key={entry.label} className="rail-group">
              <button type="button" className={`rail-item ${current === entry.label ? 'is-current' : ''}`}
                aria-expanded={isOpen} aria-haspopup="true" onClick={() => openGroup(entry)}>
                <span className="rail-icon"><SidebarIcon name={entry.icon} size={20} /></span>
                <span className="rail-label">{entry.label}</span>
              </button>
            </div>
          );
        })}
      </nav>
      {opened && (
        <div className="rail-flyout" role="menu" aria-label={opened.label}>
          <div className="rail-flyout-title">{opened.label}</div>
          {opened.items.map((item) => (
            <NavLink key={item.label} to={item.path} end={!KEEPS_ACTIVE.test(item.path)} className="flyout-link" role="menuitem"
              onClick={() => { setFlyout(null); onNavigate?.(); }}>
              <SidebarIcon name={item.icon} size={17} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      )}
    </aside>
  );
}

/* ===== Previous sidebar (kept for reference) =====
export function Sidebar({ collapsed, open, onNavigate, onToggle }) {
  ...
  return (
    <aside className={`sidebar ${open ? 'is-open' : ''}`}>
      <div className="sidebar-brand"> logo + APP_NAME "Incident Management" + toggle button </div>
      <nav aria-label="Main" className="sidebar-nav">
        full-width .nav-item rows; groups expand inline into .nav-submenu; Logout row
      </nav>
    </aside>
  );
}
Its CSS is kept commented out in styles.css under "Previous sidebar and topbar".
*/
