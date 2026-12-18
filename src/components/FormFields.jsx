import { useId, useRef, useState } from 'react';
import { Controller } from 'react-hook-form';
import { ATTACHMENT_EXTENSIONS } from '../constants';
import { formatSize, label as titleCase } from '../utils/format';
import { fileError } from '../validation/schemas';
import { Button } from './Button';
import { Alert } from './States';

export function Field({ id, label, required, error, hint, className = '', children }) {
  return (
    <div className={`field ${required ? 'is-required' : ''} ${error ? 'has-error' : ''} ${className}`}>
      {label && <label htmlFor={id}>{label}</label>}
      {children}
      {error ? <span className="field-error">{error}</span> : hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

/** Labelled input, textarea (multiline) or select (options). */
export function TextField({ label, required, error, hint, className, multiline, options, placeholderOption, ...props }) {
  const id = useId();
  const common = { id, className: 'control', required, 'aria-invalid': error ? true : undefined, ...props };
  return (
    <Field id={id} label={label} required={required} error={error} hint={hint} className={className}>
      {options ? (
        <select {...common}>
          {placeholderOption !== undefined && <option value="">{placeholderOption}</option>}
          {options.map((o) => {
            const option = typeof o === 'object' ? o : { value: o, label: titleCase(o) };
            return (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            );
          })}
        </select>
      ) : multiline ? (
        <textarea rows={4} {...common} />
      ) : (
        <input type="text" {...common} />
      )}
    </Field>
  );
}

export function PasswordInput({ label, error, ...props }) {
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <Field id={id} label={label} error={error}>
      <div className="input-affix">
        <input id={id} className="control" type={show ? 'text' : 'password'} aria-invalid={error ? true : undefined} {...props} />
        <button type="button" className="btn btn-link affix" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
            <circle cx="12" cy="12" r="3" />
            {show && <path d="M3 3l18 18" />}
          </svg>
        </button>
      </div>
    </Field>
  );
}

/** React Hook Form bindings. */
export function FormText({ control, name, ...props }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => <TextField {...props} {...field} value={field.value ?? ''} error={fieldState.error?.message} />}
    />
  );
}

export const FormSelect = FormText;

export function FormPassword({ control, name, ...props }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => <PasswordInput {...props} {...field} error={fieldState.error?.message} />}
    />
  );
}

export function FormSwitch({ control, name, label }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <label className="switch">
          <input type="checkbox" checked={!!field.value} onChange={(e) => field.onChange(e.target.checked)} />
          {label}
        </label>
      )}
    />
  );
}

export function FilePicker({ files, onChange }) {
  const input = useRef(null);
  const invalid = files.map(fileError).filter(Boolean);
  return (
    <div className="file-picker">
      <div className="file-input-box">
        <Button onClick={() => input.current?.click()}>Choose File</Button>
        <span className="file-input-name">{files.length ? files.map((f) => f.name).join(', ') : 'No file chosen'}</span>
      </div>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        data-testid="file-input"
        accept={ATTACHMENT_EXTENSIONS.map((e) => `.${e}`).join(',')}
        onChange={(e) => {
          onChange([...files, ...Array.from(e.target.files ?? [])]);
          e.target.value = '';
        }}
      />
      <span className="field-hint">Up to 10 MB each: {ATTACHMENT_EXTENSIONS.join(', ')}</span>
      {files.length > 0 && (
        <div className="row">
          {files.map((f, i) => (
            <span key={`${f.name}-${i}`} className={`chip ${fileError(f) ? 'chip-danger' : ''}`}>
              {f.name} ({formatSize(f.size)})
              <button type="button" className="chip-remove" aria-label={`Remove ${f.name}`} onClick={() => onChange(files.filter((_, n) => n !== i))}>
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      {invalid.map((m) => (
        <Alert key={m} type="error">
          {m}
        </Alert>
      ))}
    </div>
  );
}
