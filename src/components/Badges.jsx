import { PRIORITY_COLORS, STATUS_COLORS } from '../constants';
import { label } from '../utils/format';

const tinted = (color) => ({ '--badge': color });

export const StatusBadge = ({ status }) => <span className="badge" style={tinted(STATUS_COLORS[status])}>{label(status)}</span>;
export const PriorityBadge = ({ priority }) =>
  priority ? <span className="badge" style={tinted(PRIORITY_COLORS[priority])}>{priority}</span> : <>—</>;
export const ActiveBadge = ({ active }) => (
  <span className="badge" style={tinted(active ? 'var(--success)' : 'var(--neutral)')}>{active ? 'Active' : 'Inactive'}</span>
);
export const Chip = ({ children }) => <span className="chip">{children}</span>;
/** Identifier pill used for ticket numbers, codes and usernames. */
export const CodeChip = ({ value }) => <span className="chip chip-code">{value}</span>;
