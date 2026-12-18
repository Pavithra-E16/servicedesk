import { useId, useState } from 'react';
import { Field } from './FormFields';

/**
 * Searchable dropdown for single or multiple choice. Give `onSearch` to search on the server;
 * otherwise the options are filtered here.
 */
export function Combobox({
  label, options, value, onChange, getLabel = String, getKey = getLabel, multiple, onSearch, loading,
  emptyText = 'No options', autoFocus,
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(null);
  const selected = multiple ? value : value ? [value] : [];
  const shown = options.filter(
    (o) => (!multiple || !selected.some((s) => getKey(s) === getKey(o))) &&
      (onSearch || !text || getLabel(o).toLowerCase().includes(text.toLowerCase())),
  );
  const choose = (option) => {
    onChange(multiple ? [...value, option] : option);
    setText(null);
    setOpen(false);
    onSearch?.('');
  };
  const type = (next) => {
    setText(next);
    setOpen(true);
    onSearch?.(next);
    if (!multiple && value && next === '') onChange(null);
  };
  return (
    <Field id={id} label={label}>
      <div className="combo">
        {multiple &&
          selected.map((s) => (
            <span key={getKey(s)} className="chip">
              {getLabel(s)}
              <button type="button" className="chip-remove" aria-label={`Remove ${getLabel(s)}`}
                onClick={() => onChange(value.filter((v) => getKey(v) !== getKey(s)))}>
                ×
              </button>
            </span>
          ))}
        <input
          id={id} className="control" role="combobox" aria-expanded={open} aria-controls={`${id}-list`} autoComplete="off"
          autoFocus={autoFocus} value={text ?? (!multiple && value ? getLabel(value) : '')} placeholder="Type to search…"
          onChange={(e) => type(e.target.value)}
          onClick={() => setOpen(true)}
          onBlur={() => { setOpen(false); setText(null); }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); }
            if (e.key === 'Enter' && open && shown[0]) { e.preventDefault(); choose(shown[0]); }
          }}
        />
        {open && (
          <ul className="combo-list" role="listbox" id={`${id}-list`}>
            {shown.map((o) => (
              <li key={getKey(o)} role="option" aria-selected={false} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(o)}>
                {getLabel(o)}
              </li>
            ))}
            {shown.length === 0 && <li className="muted">{loading ? 'Loading…' : emptyText}</li>}
          </ul>
        )}
      </div>
    </Field>
  );
}
