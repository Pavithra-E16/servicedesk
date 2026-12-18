import { useEffect, useState } from 'react';
import { Combobox } from '../../components/Combobox';
import { ticketApi } from '../../services/ticketService';

/** Only incidents of the same project are offered; the backend validates the reference again. */
export function IncidentReferenceField({ projectId, onChange }) {
  const [text, setText] = useState('');
  const [value, setValue] = useState(null);
  const [options, setOptions] = useState([]);
  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      ticketApi.search(projectId, { type: 'INCIDENT', q: text || undefined, size: 20, sort: 'createdDate,desc' })
        .then((r) => current && setOptions(r.content))
        .catch(() => current && setOptions([]));
    }, 250);
    return () => { current = false; clearTimeout(timer); };
  }, [projectId, text]);
  return (
    <Combobox label="Incident reference (optional)" options={options} value={value} onSearch={setText} emptyText="No incidents found"
      getLabel={(o) => `${o.ticketNumber} — ${o.summary}`} getKey={(o) => o.id}
      onChange={(v) => { setValue(v); onChange(v?.id); }} />
  );
}
