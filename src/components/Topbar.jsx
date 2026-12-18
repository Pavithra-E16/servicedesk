import { useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store';
import { logout } from '../store/slices/authSlice';
import { selectProject } from '../store/slices/projectSlice';
import { useColorMode } from '../theme';
import { Brand } from './Brand';
import { IconButton } from './Button';
import { Dropdown, MenuItem } from './Dropdown';
import { NotificationBell } from './NotificationBell';
import { TicketSearch } from './TicketSearch';

function ProjectSwitcher() {
  const { items, selectedId } = useAppSelector((s) => s.project);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  if (items.length === 0) return null;
  const change = (id) => {
    if (!id) return;
    dispatch(selectProject(id));
    // Stay on the same section; a record id from the old project is meaningless in the new one.
    const section = /^\/projects\/\d+\/(.+)$/.exec(pathname)?.[1];
    if (!section) navigate(`/projects/${id}/dashboard`);
    else navigate(`/projects/${id}/${/^tickets\/\d+/.test(section) ? 'tickets' : section}`);
  };
  return (
    <select className="control project-switcher" aria-label="Project" value={selectedId ?? ''} onChange={(e) => change(Number(e.target.value))}>
      {!selectedId && <option value="">Select a project</option>}
      {items.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
    </select>
  );
}

const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

export function Topbar({ onToggle }) {
  const me = useAppSelector((s) => s.auth.me);
  const { mode, toggle } = useColorMode();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const signOut = async () => {
    await dispatch(logout());
    navigate('/login', { replace: true });
  };
  return (
    <header className="topbar">
      {onToggle && <IconButton label="Toggle navigation" symbol="☰" onClick={onToggle} />}
      <span className="topbar-brand"><Brand /></span>
      <ProjectSwitcher />
      <div className="push-right topbar-search"><TicketSearch /></div>
      <IconButton label="Toggle theme" symbol={mode === 'light' ? '☾' : '☀'} onClick={toggle} />
      <NotificationBell />
      <Dropdown title={me.fullName} trigger={(props) => (
        <button type="button" className="avatar-button" aria-label="Account menu" {...props}>
          <span className="avatar" aria-hidden="true">{initials(me.fullName)}</span>
          <span className="avatar-name" aria-hidden="true">{me.fullName}</span>
        </button>
      )}>
        {(close) => (
          <div className="menu-actions">
            <MenuItem onClick={() => void signOut()}>Logout</MenuItem>
            <MenuItem onClick={close}>Cancel</MenuItem>
          </div>
        )}
      </Dropdown>
    </header>
  );
}
