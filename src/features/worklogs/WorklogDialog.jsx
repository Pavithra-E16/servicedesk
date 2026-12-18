import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { FormText } from '../../components/FormFields';
import { FormDialog, submitForm } from '../../components/Modal';
import { toast } from '../../components/ToastNotification';
import { useProject } from '../../hooks/useProject';
import { worklogApi } from '../../services/worklogService';
import { todayIn } from '../../utils/format';
import { worklogSchema } from '../../validation/schemas';

/** Hours are calculated by the backend and never sent from here. */
export function WorklogDialog({ ticketId, worklog, onClose, onDone, Shell = FormDialog, ...shell }) {
  const { projectId, project } = useProject();
  const today = todayIn(project.timeZone);
  const schema = useMemo(() => worklogSchema(today, project.allowOvernightWorklogs), [today, project.allowOvernightWorklogs]);
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      workDate: worklog?.workDate ?? today, startTime: worklog?.startTime.slice(0, 5) ?? '',
      endTime: worklog?.endTime.slice(0, 5) ?? '', description: worklog?.description ?? '',
    },
  });
  return (
    <Shell {...shell} title={worklog ? 'Edit worklog' : 'Add worklog'} onClose={onClose} onSubmit={submitForm(handleSubmit, async (v) => {
      if (worklog) await worklogApi.update(projectId, worklog.id, v);
      else await worklogApi.add(projectId, ticketId, v);
      toast.success('Worklog saved');
      onDone();
    })}>
      <FormText control={control} name="workDate" label="Work date" type="date" />
      <div className="form-grid">
        <FormText control={control} name="startTime" label="Start time" type="time" />
        <FormText control={control} name="endTime" label="End time" type="time" />
      </div>
      <FormText control={control} name="description" label="Work description" multiline rows={3} />
    </Shell>
  );
}
