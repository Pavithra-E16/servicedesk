import { Link } from 'react-router-dom';
import { IconButton } from './Button';
import { SidebarIcon } from './SidebarIcon';

/** `onBack` adds a small back button before the title; used on the create and add pages. */
export function PageHeader({ title, crumbs, actions, onBack }) {
  return (
    <div className="page-header">
      {crumbs && (
        <nav className="crumbs" aria-label="Breadcrumb">
          {crumbs.map((c) => (c.to ? <Link key={c.label} to={c.to}>{c.label}</Link> : <span key={c.label}>{c.label}</span>))}
        </nav>
      )}
      <div className="row-between">
        <div className="row">
          {onBack && <IconButton label="Back" className="back-button" symbol={<SidebarIcon name="back" size={16} />} onClick={onBack} />}
          <h1>{title}</h1>
        </div>
        <div className="row">{actions}</div>
      </div>
    </div>
  );
}
