import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ticketApi } from '../services/ticketService';
import { useAppSelector } from '../store';
import { label } from '../utils/format';

/** Searches ticket number and summary inside the selected project only. */
export function TicketSearch() {
  const projectId = useAppSelector((s) => s.project.selectedId);
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [options, setOptions] = useState(null);
  useEffect(() => {
    setOptions(null);
    if (!projectId || text.trim().length < 2) return;
    let current = true;
    const timer = setTimeout(() => {
      ticketApi.search(projectId, { q: text.trim(), size: 10 })
        .then((r) => current && setOptions(r.content))
        .catch(() => current && setOptions([]));
    }, 300);
    return () => { current = false; clearTimeout(timer); };
  }, [text, projectId]);
  if (!projectId) return null;
  const open = (t) => { setText(''); navigate(`/projects/${t.projectId}/tickets/${t.id}`); };
  return (
    <div className="ticket-search combo">
      <input type="search" className="control" role="combobox" aria-expanded={!!options} aria-controls="ticket-results"
        aria-label="Search tickets" placeholder="⌕ Search tickets" value={text} autoComplete="off"
        onChange={(e) => setText(e.target.value)} onBlur={() => setOptions(null)}
        onKeyDown={(e) => { if (e.key === 'Enter' && options?.[0]) open(options[0]); if (e.key === 'Escape') setText(''); }} />
      {options && (
        <ul className="combo-list" role="listbox" id="ticket-results">
          {options.map((o) => (
            <li key={o.id} role="option" aria-selected={false} onMouseDown={(e) => e.preventDefault()} onClick={() => open(o)}>
              {o.ticketNumber} · {label(o.type)} · {o.summary}
            </li>
          ))}
          {options.length === 0 && <li className="muted">No tickets found</li>}
        </ul>
      )}
    </div>
  );
}
