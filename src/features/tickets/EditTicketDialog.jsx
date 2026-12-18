import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormSelect, FormText } from '../../components/FormFields';
import { FormDialog, submitForm } from '../../components/Modal';
import { toast } from '../../components/ToastNotification';
import { PRIORITIES } from '../../constants';
import { ticketApi } from '../../services/ticketService';
import { editTicketSchema } from '../../validation/schemas';
import { CustomerContextFields, contextBody, contextOf } from './CustomerContextFields';
import { IncidentReferenceField } from './IncidentReferenceField';

export function EditTicketDialog({ ticket, onClose, onDone }) {
  const [incidentId, setIncidentId] = useState();
  const [context, setContext] = useState(() => contextOf(ticket.customerContext));
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(editTicketSchema),
    defaultValues: {
      summary: ticket.summary, description: ticket.description,
      usersImpacted: ticket.details?.usersImpacted?.toString() ?? '', priority: ticket.details?.priority ?? '',
    },
  });
  return (
    <FormDialog title={`Edit ${ticket.ticketNumber}`} onClose={onClose} onSubmit={submitForm(handleSubmit, async (v) => {
      // The backend rejects fields that do not apply to the ticket type.
      await ticketApi.update(ticket.projectId, ticket.id, {
        summary: v.summary, description: v.description,
        usersImpacted: ticket.type !== 'ENHANCEMENT' && v.usersImpacted !== '' ? Number(v.usersImpacted) : undefined,
        priority: ticket.type === 'INCIDENT' && v.priority ? v.priority : undefined,
        incidentTicketId: ticket.type === 'PROBLEM' ? incidentId : undefined,
        // Omitted when unchanged; {} clears the classification.
        customerContext: JSON.stringify(context) === JSON.stringify(contextOf(ticket.customerContext)) ? undefined : contextBody(context),
      });
      toast.success('Ticket updated');
      onDone();
    })}>
      <CustomerContextFields projectId={ticket.projectId} value={context} onChange={setContext} />
      <FormText control={control} name="summary" label="Summary" required />
      <FormText control={control} name="description" label="Detailed description" multiline rows={5} required />
      {ticket.type !== 'ENHANCEMENT' && <FormText control={control} name="usersImpacted" label="Number of users impacted" type="number" />}
      {ticket.type === 'INCIDENT' && <FormSelect control={control} name="priority" label="Priority" options={PRIORITIES.map((p) => ({ value: p, label: p }))} />}
      {ticket.type === 'PROBLEM' && <IncidentReferenceField projectId={ticket.projectId} onChange={setIncidentId} />}
    </FormDialog>
  );
}
