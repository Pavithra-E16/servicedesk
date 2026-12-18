import { Button } from '../components/Button';
import { PageHeader } from '../components/PageHeader';
import { useColorMode } from '../theme';

/** Interface preferences, kept in this browser. */
export function SettingsPage() {
  const { mode, toggle, collapsed, setCollapsed } = useColorMode();
  return (
    <>
      <PageHeader title="Settings" />
      <div className="card card-body stack narrow">
        <label className="switch">
          <input type="checkbox" checked={mode === 'dark'} onChange={toggle} />
          Dark theme
        </label>
        <label className="switch">
          <input type="checkbox" checked={collapsed} onChange={(e) => setCollapsed(e.target.checked)} />
          Collapse the sidebar to icons
        </label>
        <div><Button to="/profile">Change password</Button></div>
      </div>
    </>
  );
}
