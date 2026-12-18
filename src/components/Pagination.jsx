import { IconButton } from './Button';

export function Pagination({ page, size, total, onPage, onSize }) {
  const pages = Math.max(1, Math.ceil(total / size));
  const nav = (label, symbol, target, disabled) => (
    <IconButton label={label} symbol={symbol} className="is-bordered" disabled={disabled} onClick={() => onPage(target)} />
  );
  return (
    <div className="pagination">
      <span className="muted">Page Size:</span>
      <select className="control page-size" aria-label="Page size" value={size} onChange={(e) => onSize(Number(e.target.value))}>
        {[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      <span className="muted">{total === 0 ? 0 : page * size + 1} to {Math.min(total, (page + 1) * size)} of {total}</span>
      {nav('First page', '«', 0, page === 0)}
      {nav('Previous page', '‹', page - 1, page === 0)}
      <span className="page-pill">Page {page + 1} of {pages}</span>
      {nav('Next page', '›', page + 1, page + 1 >= pages)}
      {nav('Last page', '»', pages - 1, page + 1 >= pages)}
    </div>
  );
}
