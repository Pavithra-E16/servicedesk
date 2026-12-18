import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { FormSelect, FormSwitch, FormText } from '../../components/FormFields';
import { FormDialog, submitForm } from '../../components/Modal';
import { toast } from '../../components/ToastNotification';
import { projectApi } from '../../services/projectService';
import { useAppDispatch } from '../../store';
import { reloadSession } from '../../store/slices/authSlice';
import { projectSchema } from '../../validation/schemas';

const ZONES = [...new Set(['UTC', 'Asia/Kolkata', ...Intl.supportedValuesOf('timeZone')])].map((z) => ({ value: z, label: z }));

export function ProjectFormDialog({ project, onClose, onDone, Shell = FormDialog, ...shell }) {
  const dispatch = useAppDispatch();
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: project?.name ?? '', code: project?.code ?? '', description: project?.description ?? '',
      timeZone: project?.timeZone ?? 'Asia/Kolkata', allowOvernightWorklogs: project?.allowOvernightWorklogs ?? false,
    },
  });
  return (
    <Shell {...shell} title={project ? 'Edit project' : 'Create project'} onClose={onClose} onSubmit={submitForm(handleSubmit, async ({ code, ...body }) => {
      if (project) await projectApi.update(project.id, body);
      else await projectApi.create({ ...body, code });
      toast.success('Project saved');
      void dispatch(reloadSession());
      onDone();
    })}>
      <FormText control={control} name="name" label="Project name" required />
      <FormText control={control} name="code" label="Project code" required disabled={!!project} hint="Used in ticket numbers. Cannot be changed later." />
      <FormText control={control} name="description" label="Description" multiline rows={2} />
      <FormSelect control={control} name="timeZone" label="Project time zone" options={ZONES} />
      <FormSwitch control={control} name="allowOvernightWorklogs" label="Allow worklogs that run past midnight" />
    </Shell>
  );
}
