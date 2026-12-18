import { useState } from 'react';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { Alert } from '../../components/States';
import { toast } from '../../components/ToastNotification';
import { errorMessage } from '../../services/apiClient';
import { userApi } from '../../services/userService';

// What each dependency name in the backend's 409 message means for the person reading it.
const EXPLAIN = {
  tickets: 'Tickets created by, assigned to, resolved or reopened by this user',
  'ticket assignment history': 'Entries in the assignment history of tickets',
  'ticket history': 'Changes this user made to tickets',
  worklogs: 'Worklogs logged by this user',
  'worklog history': 'Changes this user made to worklogs',
  attachments: 'Files uploaded by this user',
  'project/role assignments': 'Project memberships and role assignments',
  'audit log entries': 'Audit log entries recorded for this user',
};

/** The backend names every kind of dependent record in its 409 message: "... because related records exist: a, b, c". */
const dependenciesOf = (error) => {
  const text = errorMessage(error);
  const at = text.indexOf('related records exist:');
  return at < 0 ? [] : text.slice(at + 'related records exist:'.length).split(',').map((s) => s.trim()).filter(Boolean);
};

/**
 * Permanent deletion is allowed only when the user has no history. The backend decides: it refuses with 409 and the
 * list of dependent records, which is shown here with Deactivate as the alternative. Nothing related is changed or removed.
 */
export function DeleteUserDialog({ user, onClose, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [blockedBy, setBlockedBy] = useState(null);

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await userApi.remove(user.id);
      toast.success(`User ${user.username} was permanently deleted`);
      onDone();
      onClose();
    } catch (e) {
      const deps = e.response?.status === 409 ? dependenciesOf(e) : [];
      if (deps.length > 0) {
        setBlockedBy(deps);
        toast.error(`${user.username} cannot be deleted: related records exist`);
      } else {
        setError(errorMessage(e));
        toast.error(errorMessage(e));
      }
      setBusy(false);
    }
  };

  const deactivate = async () => {
    setBusy(true);
    try {
      await userApi.setStatus(user.id, false);
      toast.success(`User ${user.username} was deactivated. All history was kept.`);
      onDone();
      onClose();
    } catch (e) {
      setError(errorMessage(e));
      toast.error(errorMessage(e));
      setBusy(false);
    }
  };

  if (blockedBy) {
    return (
      <Modal title="User cannot be deleted" onClose={onClose}>
        <div className="stack">
          <Alert type="warning">
            <strong>{user.fullName}</strong> ({user.username}) has related records, so permanent deletion is blocked.
            Nothing was changed.
          </Alert>
          <div>
            <h3 className="dialog-heading">Related records found</h3>
            <ul className="dependency-list">
              {blockedBy.map((d) => (
                <li key={d}><strong>{d}</strong><span>{EXPLAIN[d] ?? 'Records that refer to this user'}</span></li>
              ))}
            </ul>
          </div>
          {user.active
            ? <p className="muted">Deactivate the user instead. They can no longer sign in, and every ticket, worklog, attachment and history entry stays exactly as it is.</p>
            : <p className="muted">This user is already inactive. Their history stays intact.</p>}
          {error && <Alert type="error">{error}</Alert>}
          <div className="row-end">
            <Button onClick={onClose} disabled={busy}>Close</Button>
            {user.active && <Button variant="warning-solid" onClick={deactivate} disabled={busy}>{busy ? 'Deactivating…' : 'Deactivate user'}</Button>}
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Delete user" onClose={busy ? undefined : onClose}>
      <div className="stack">
        <p>Permanently delete <strong>{user.fullName}</strong> ({user.username})? This cannot be undone.</p>
        <p className="muted">
          Deletion only works for a user with no tickets, worklogs, attachments, project roles or audit history.
          Otherwise it is refused, and you can deactivate the user instead. No related records are ever removed.
        </p>
        {error && <Alert type="error">{error}</Alert>}
        <div className="row-end">
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          {user.active && <Button onClick={deactivate} disabled={busy}>Deactivate instead</Button>}
          <Button variant="danger" onClick={remove} disabled={busy}>{busy ? 'Deleting…' : 'Delete permanently'}</Button>
        </div>
      </div>
    </Modal>
  );
}
