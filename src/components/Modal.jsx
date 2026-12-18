import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { errorMessage } from '../services/apiClient';
import { Button, IconButton } from './Button';
import { PageHeader } from './PageHeader';
import { Alert } from './States';

export function Modal({ title, onClose, wide, children }) {
  const id = useId();
  const panel = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    if (!panel.current.contains(document.activeElement)) panel.current.focus();
    return () => previous?.focus?.();
  }, []);
  return createPortal(
    <div className="modal-backdrop">
      <div ref={panel} className={`modal card ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}
        onKeyDown={(e) => e.key === 'Escape' && onClose?.()}>
        <header className="modal-header">
          <h2 id={id}>{title}</h2>
          <IconButton label="Close dialog" symbol="×" onClick={onClose} />
        </header>
        <div className="modal-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/** Runs the submit, keeps errors on screen, and calls onClose only on success. */
function useFormSubmit(onSubmit, onClose) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit(event);
      onClose();
    } catch (e) {
      // A validation failure raised by the form itself has no message to show.
      if (e !== INVALID) setError(errorMessage(e));
      setBusy(false);
    }
  };
  return { busy, error, submit };
}

function FormBody({ form, submitLabel, danger, onClose, children }) {
  return (
    <form onSubmit={form.submit} noValidate className="stack">
      {form.error && <Alert type="error">{form.error}</Alert>}
      {children}
      <div className="row-end">
        <Button onClick={onClose} disabled={form.busy}>Cancel</Button>
        <Button type="submit" variant={danger ? 'danger' : 'primary'} disabled={form.busy}>{submitLabel}</Button>
      </div>
    </form>
  );
}

export function FormDialog({ title, submitLabel = 'Save', danger, wide, children, onClose, onSubmit }) {
  const form = useFormSubmit(onSubmit, onClose);
  return (
    <Modal title={title} wide={wide} onClose={form.busy ? undefined : onClose}>
      <FormBody form={form} submitLabel={submitLabel} danger={danger} onClose={onClose}>{children}</FormBody>
    </Modal>
  );
}

/** The same form as a full page. */
export function FormPage({ title, crumbs, submitLabel = 'Save', children, onClose, onSubmit }) {
  const form = useFormSubmit(onSubmit, onClose);
  return (
    <>
      <PageHeader title={title} crumbs={crumbs} onBack={onClose} />
      <div className="card card-body page-form">
        <FormBody form={form} submitLabel={submitLabel} onClose={onClose}>{children}</FormBody>
      </div>
    </>
  );
}

const INVALID = Symbol('invalid form');

/** Adapts React Hook Form's handleSubmit so a failed validation keeps the dialog open. */
export const submitForm = (handleSubmit, action) => async () => {
  let ok = true;
  let failure;
  await handleSubmit(
    async (values) => {
      try { await action(values); } catch (e) { failure = e; }
    },
    () => { ok = false; },
  )();
  if (!ok) throw INVALID;
  if (failure) throw failure;
};

export const ConfirmDialog = ({ title, message, confirmLabel, onClose, onConfirm }) => (
  <FormDialog title={title} submitLabel={confirmLabel} danger onClose={onClose} onSubmit={onConfirm}>
    <p>{message}</p>
  </FormDialog>
);
