import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../../../components/Button';
import { FormText } from '../../../components/FormFields';
import { FormDialog, submitForm } from '../../../components/Modal';
import { Alert } from '../../../components/States';
import { toast } from '../../../components/ToastNotification';
import { errorMessage } from '../../../services/apiClient';
import { ticketApi } from '../../../services/ticketService';
import { commentSchema, reopenSchema } from '../../../validation/schemas';
import { AssignDialog } from '../assignment/AssignDialog';

export function ResolveDialog({ ticket, onClose, onDone }) {
  const { control, handleSubmit } = useForm({ resolver: zodResolver(commentSchema), defaultValues: { comments: '' } });
  return (
    <FormDialog title="Resolve ticket" submitLabel="Resolve" onClose={onClose}
      onSubmit={submitForm(handleSubmit, async (v) => { await ticketApi.resolve(ticket.projectId, ticket.id, v.comments || undefined); onDone(); })}>
      <Alert>A resolved ticket closes automatically 24 hours later unless it is reopened.</Alert>
      <FormText control={control} name="comments" label="Resolution comments (optional)" multiline rows={3} />
    </FormDialog>
  );
}

export function ReopenDialog({ ticket, onClose, onDone }) {
  const { control, handleSubmit } = useForm({ resolver: zodResolver(reopenSchema), defaultValues: { reason: '' } });
  return (
    <FormDialog title="Reopen ticket" submitLabel="Reopen" onClose={onClose}
      onSubmit={submitForm(handleSubmit, async (v) => { await ticketApi.reopen(ticket.projectId, ticket.id, v.reason); onDone(); })}>
      <FormText control={control} name="reason" label="Reopen reason" multiline rows={3} required />
    </FormDialog>
  );
}

/** Nothing is shown as changed until the backend confirms it; onChanged then reloads the ticket. */
export function WorkflowActions({ ticket, actions, onChanged }) {
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const done = (message) => () => { toast.success(message); onChanged(); };
  const run = async (action, message) => {
    setBusy(true);
    try {
      await action();
      done(message)();
    } catch (e) {
      toast.error(errorMessage(e));
      onChanged();
    } finally {
      setBusy(false);
    }
  };
  const close = () => setDialog(null);
  return (
    <div className="row">
      {actions.assignToMe && <Button disabled={busy} onClick={() => run(() => ticketApi.assign(ticket.projectId, ticket.id, {}), 'Ticket assigned to you')}>Assign to me</Button>}
      {(actions.assign || actions.reassign) && <Button icon="☺" onClick={() => setDialog('assign')}>{actions.reassign ? 'Reassign' : 'Assign'}</Button>}
      {actions.startWork && <Button variant="primary" icon="▶" disabled={busy} onClick={() => run(() => ticketApi.startWork(ticket.projectId, ticket.id), 'Work started')}>Start work</Button>}
      {actions.resolve && <Button variant="success" icon="✓" onClick={() => setDialog('resolve')}>Resolve</Button>}
      {actions.reopen && <Button variant="warning" icon="↺" onClick={() => setDialog('reopen')}>Reopen</Button>}
      {dialog === 'assign' && <AssignDialog ticket={ticket} onClose={close} onDone={done('Assignment saved')} />}
      {dialog === 'resolve' && <ResolveDialog ticket={ticket} onClose={close} onDone={done('Ticket resolved')} />}
      {dialog === 'reopen' && <ReopenDialog ticket={ticket} onClose={close} onDone={done('Ticket reopened')} />}
    </div>
  );
}
