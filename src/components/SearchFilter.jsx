import { useEffect, useState } from 'react';

export function SearchBox({ value, onChange, placeholder = 'Search…' }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  useEffect(() => {
    if (text === value) return;
    const timer = setTimeout(() => onChange(text), 350);
    return () => clearTimeout(timer);
  }, [text, value, onChange]);
  return (
    <div className="search-box">
      <span aria-hidden="true">⌕</span>
      <input type="search" className="control" aria-label="Search" placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} />
    </div>
  );
}

/** Search on the left, buttons on the right, optional filters underneath. */
export const SearchFilter = ({ search, buttons, filters }) => (
  <div className="table-toolbar">
    <div className="row-between">
      {search}
      <div className="row">{buttons}</div>
    </div>
    {filters && <div className="filters">{filters}</div>}
  </div>
);
