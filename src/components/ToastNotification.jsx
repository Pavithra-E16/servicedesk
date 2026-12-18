import { useSyncExternalStore } from 'react';

let items = [];
let nextId = 1;
const listeners = new Set();
const publish = (next) => { items = next; listeners.forEach((l) => l()); };
const dismiss = (id) => publish(items.filter((t) => t.id !== id));

function show(type, message, { autoClose = 5000 } = {}) {
  const id = nextId++;
  publish([...items, { id, type, message }]);
  if (autoClose) setTimeout(() => dismiss(id), autoClose);
}

export const toast = {
  success: (message, options) => show('success', message, options),
  error: (message, options) => show('error', message, options),
};

export function ToastContainer() {
  const list = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => items);
  return (
    <div className="toasts" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className={`toast toast-${t.type}`} role={t.type === 'error' ? 'alert' : 'status'}>
          <span aria-hidden="true">{t.type === 'error' ? '!' : '✓'}</span>
          <p>{t.message}</p>
          <button type="button" aria-label="Dismiss" onClick={() => dismiss(t.id)}>×</button>
        </div>
      ))}
    </div>
  );
}
