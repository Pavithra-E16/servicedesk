import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Chip } from '../components/Badges';
import { Button } from '../components/Button';
import { Fields } from '../components/Fields';
import { FormPassword } from '../components/FormFields';
import { PageHeader } from '../components/PageHeader';
import { Alert } from '../components/States';
import { toast } from '../components/ToastNotification';
import { errorMessage } from '../services/apiClient';
import { authApi } from '../services/authService';
import { tokenStore } from '../services/tokenStore';
import { useAppDispatch, useAppSelector } from '../store';
import { sessionExpired } from '../store/slices/authSlice';
import { label } from '../utils/format';
import { changePasswordSchema } from '../validation/schemas';

export function ProfilePage() {
  const me = useAppSelector((s) => s.auth.me);
  const dispatch = useAppDispatch();
  const [error, setError] = useState(null);
  const { control, handleSubmit, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(changePasswordSchema), defaultValues: { currentPassword: '', newPassword: '', confirm: '' },
  });
  const submit = handleSubmit(async (v) => {
    setError(null);
    try {
      await authApi.changePassword(v.currentPassword, v.newPassword);
      // The backend revokes every session on a password change.
      toast.success('Password changed. Please log in again.');
      tokenStore.clear();
      dispatch(sessionExpired());
    } catch (e) {
      setError(errorMessage(e));
    }
  });
  return (
    <>
      <PageHeader title="Profile" />
      <div className="stack narrow">
        <div className="card card-body"><Fields items={[['Full name', me.fullName], ['Username', me.username], ['Email', me.email], ['User ID', me.id]]} /></div>
        <div className="card card-body">
          <h2 className="card-title">My projects and roles</h2>
          {me.projects.length === 0 && <p className="muted">No project memberships.</p>}
          {me.projects.map((p) => (
            <div key={p.projectId} className="row">
              <span>{p.projectCode} — {p.projectName}</span>
              {p.roles.map((r) => <Chip key={r}>{label(r)}</Chip>)}
            </div>))}
        </div>
        <form className="card card-body stack" onSubmit={submit} noValidate>
          <h2>Change password</h2>
          {error && <Alert type="error">{error}</Alert>}
          <FormPassword control={control} name="currentPassword" label="Current password" autoComplete="current-password" />
          <FormPassword control={control} name="newPassword" label="New password" autoComplete="new-password" />
          <FormPassword control={control} name="confirm" label="Confirm new password" autoComplete="new-password" />
          <div><Button type="submit" variant="primary" disabled={isSubmitting}>Change password</Button></div>
        </form>
      </div>
    </>
  );
}
