import { Link } from 'react-router-dom';

export const CardGrid = ({ children }) => <div className="stat-grid">{children}</div>;

export function SummaryCard({ title, value, to, tone = 'primary', symbol = '▦' }) {
  const body = (
    <>
      <span className="stat-symbol" aria-hidden="true">{symbol}</span>
      <span>
        <span className="stat-title">{title}</span>
        <span className="stat-value">{value}</span>
      </span>
    </>
  );
  const className = `stat card stat-${tone}`;
  return to ? <Link className={className} to={to}>{body}</Link> : <div className={className}>{body}</div>;
}
