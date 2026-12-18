import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../components/Button';
import { FilePicker, FormSelect, FormText, TextField } from '../../components/FormFields';
import { PageHeader } from '../../components/PageHeader';
import { Alert } from '../../components/States';
import { toast } from '../../components/ToastNotification';
import { PRIORITIES } from '../../constants';
import { useProject } from '../../hooks/useProject';
import { errorMessage } from '../../services/apiClient';
import { attachmentApi } from '../../services/attachmentService';
import { ticketApi } from '../../services/ticketService';
import { label, todayIn } from '../../utils/format';
import { ticketScope } from '../../utils/permissions';
import { enhancementSchema, fileError, incidentSchema, problemSchema } from '../../validation/schemas';
import { CustomerContextFields, NO_CONTEXT, contextBody } from './CustomerContextFields';
import { IncidentReferenceField } from './IncidentReferenceField';

const SCHEMAS = { INCIDENT: incidentSchema, PROBLEM: problemSchema, ENHANCEMENT: enhancementSchema };

export function CreateTicketForm({ type, onCancel, onCreated }) {
  const { project, projectId, can } = useProject();
  const today = todayIn(project.timeZone);
  const schema = useMemo(() => SCHEMAS[type](today), [type, today]);
  const { control, handleSubmit, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { date: today, summary: '', description: '', usersImpacted: '', priority: '' },
  });
  const [files, setFiles] = useState([]);
  const [incidentId, setIncidentId] = useState();
  const [context, setContext] = useState(NO_CONTEXT);
  const [error, setError] = useState(null);
  const name = label(type);

  const submit = handleSubmit(async (v) => {
    setError(null);
    if (files.some(fileError)) { setError('Remove the files that cannot be uploaded.'); return; }
    const common = { summary: v.summary, description: v.description, customerContext: context.customerId ? contextBody(context) : undefined };
    try {
      // Ticket number, creator, dates and status are all assigned by the backend.
      const ticket = type === 'INCIDENT'
        ? await ticketApi.createIncident(projectId, { ...common, incidentDate: v.date, usersImpacted: Number(v.usersImpacted), priority: v.priority })
        : type === 'PROBLEM'
          ? await ticketApi.createProblem(projectId, { ...common, problemDate: v.date, usersImpacted: Number(v.usersImpacted), incidentTicketId: incidentId, classification: 'L4' })
          : await ticketApi.createEnhancement(projectId, { ...common, enhancementDate: v.date });
      toast.success(`${ticket.ticketNumber} created`);
      // The ticket exists now, so a failed upload is reported without failing the whole form.
      for (const file of files) {
        try {
          await attachmentApi.upload(projectId, ticket.id, file);
        } catch (e) {
          toast.error(`${file.name} was not uploaded: ${errorMessage(e)}`, { autoClose: false });
        }
      }
      onCreated(ticket);
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  return (
    <form className="stack" onSubmit={submit} noValidate>
      {error && <Alert type="error">{error}</Alert>}
      <div className="form-grid">
        <FormText control={control} name="date" type="date" label={`${name} date`} required max={type === 'ENHANCEMENT' ? undefined : today} />
        {type === 'INCIDENT' && (
          <FormSelect control={control} name="priority" label="Priority" required placeholderOption="Choose…" options={PRIORITIES.map((p) => ({ value: p, label: p }))} />
        )}
        {type !== 'ENHANCEMENT' && <FormText control={control} name="usersImpacted" label="Number of users impacted" type="number" min="0" required />}
        {type === 'PROBLEM' && <TextField label="Classification" value="L4" disabled />}
        <CustomerContextFields projectId={projectId} value={context} onChange={setContext} />
        <FormText className="span-all" control={control} name="summary" label="Summary" required />
        <FormText className="span-all" control={control} name="description" label="Detailed description" multiline rows={5} required />
        {type === 'PROBLEM' && <div className="span-all"><IncidentReferenceField projectId={projectId} onChange={setIncidentId} /></div>}
      </div>
      {can('ATTACHMENT_UPLOAD') && (
        <fieldset className="form-section">
          <legend>Attachments</legend>
          <FilePicker files={files} onChange={setFiles} />
        </fieldset>
      )}
      <div className="row-end">
        <Button onClick={onCancel} disabled={isSubmitting}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={isSubmitting}>{isSubmitting ? 'Submitting…' : `Create ${name.toLowerCase()}`}</Button>
      </div>
    </form>
  );
}

export function CreateTicketPage({ type }) {
  const { project, projectId, can } = useProject();
  const navigate = useNavigate();
  const returnTo = useLocation().state?.returnTo;
  const name = label(type).toLowerCase();
  // The list the user came from, so the path reads "DEMO / My tickets / New incident".
  const lists = { tickets: ticketScope(can), incidents: 'Incidents', problems: 'Problems',
    enhancements: 'Enhancements', unassigned: 'Unassigned tickets', 'assigned-to-me': 'My assigned tickets' };
  const from = returnTo?.split('/').pop();
  const listLabel = lists[from] ?? lists[`${name}s`] ?? 'Tickets';
  const listPath = returnTo ?? `/projects/${projectId}/${name}s`;
  return (
    <>
      <PageHeader title={`Create ${name}`} crumbs={[{ label: project.code, to: `/projects/${projectId}/dashboard` }, { label: listLabel, to: listPath }, { label: `New ${name}` }]}
        onBack={() => navigate(returnTo ?? -1)} />
      <div className="card card-body page-form">
        <CreateTicketForm type={type} onCancel={() => navigate(returnTo ?? -1)}
          onCreated={(t) => navigate(returnTo ?? `/projects/${projectId}/tickets/${t.id}`, { replace: true })} />
      </div>
    </>
  );
}
