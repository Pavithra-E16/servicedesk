// Role permission matrix. Modules, actions and permissions all come from the backend; nothing is
// defined here. A role's permissions are global data, so this screen is not project-scoped.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button';
import { TextField } from '../../components/FormFields';
import { ConfirmDialog } from '../../components/Modal';
import { SidebarIcon } from '../../components/SidebarIcon';
import { Alert, Loadable } from '../../components/States';
import { toast } from '../../components/ToastNotification';
import { useAsync } from '../../hooks/useAsync';
import { errorMessage } from '../../services/apiClient';
import { roleApi } from '../../services/roleService';
import { useAppDispatch } from '../../store';
import { reloadSession } from '../../store/slices/authSlice';

const ACTIONS = [['ADD', 'Add'], ['EDIT', 'Edit'], ['DELETE', 'Delete'], ['VIEW', 'View']];

const permissionsOf = (module) => [...module.permissions, ...module.advancedPermissions];
const assignedCodes = (matrix) => matrix.modules.flatMap(permissionsOf).filter((p) => p.assigned).map((p) => p.permissionCode);
const sameSet = (a, b) => a.size === b.size && [...a].every((c) => b.has(c));
// What a row's checkbox covers: the Add/Edit/Delete/View permissions, or, for a module that has none
// of those, its own special ones. Otherwise special permissions are only changed one by one under "More".
const rowPermissions = (module) => (module.permissions.length > 0 ? module.permissions : module.advancedPermissions);

// The backend marks "create incidents" and the like SPECIAL; they are shown in the Add column.
const isCreate = (p) => /_CREATE(_|$)/.test(p.permissionCode);
function withCreateUnderAdd(module) {
  return {
    ...module,
    permissions: [...module.permissions, ...module.advancedPermissions.filter(isCreate).map((p) => ({ ...p, action: 'ADD' }))],
    advancedPermissions: module.advancedPermissions.filter((p) => !isCreate(p)),
  };
}

/** A checkbox for "all of these": ticked, half-ticked or empty depending on the selection. */
function GroupCheckbox({ label, permissions, selected, disabled, onChange }) {
  const codes = permissions.filter((p) => p.selectable).map((p) => p.permissionCode);
  const held = permissions.filter((p) => selected.has(p.permissionCode)).length;
  const all = permissions.length > 0 && held === permissions.length;
  const some = held > 0 && !all;
  return (
    <input type="checkbox" aria-label={label} title={permissions.map((p) => p.permissionName).join(', ')} checked={all} disabled={disabled || codes.length === 0}
      ref={(el) => { if (el) el.indeterminate = some; }}
      // Ticks everything selectable unless it already is, in which case it clears it.
      onChange={() => onChange(codes, !codes.every((c) => selected.has(c)))} />
  );
}

const PermissionBox = ({ permission, selected, disabled, onChange, label }) => (
  <input type="checkbox" aria-label={label} title={`${permission.permissionName} (${permission.permissionCode})`}
    checked={selected.has(permission.permissionCode)} disabled={disabled || !permission.selectable}
    onChange={(e) => onChange([permission.permissionCode], e.target.checked)} />
);

/** The table frame and its headers, shown with or without a role selected. */
const MatrixTable = ({ children }) => (
  <div className="matrix-box mb">
    <div className="table-scroll matrix-scroll">
      <table className="data-table matrix-table">
        <thead>
          <tr>
            <th className="matrix-num">#</th>
            <th>Module Name</th>
            {ACTIONS.map(([action, title]) => <th key={action} className="matrix-check">{title}</th>)}
          </tr>
        </thead>
        {children}
      </table>
    </div>
  </div>
);

function ModuleRow({ module: source, ...boxProps }) {
  const module = withCreateUnderAdd(source);
  const [open, setOpen] = useState(false);
  const special = module.advancedPermissions;
  const held = special.filter((p) => boxProps.selected.has(p.permissionCode)).length;
  return (
    <tbody>
      <tr>
        <td className="matrix-num"><GroupCheckbox label={`Select all ${module.moduleName}`} permissions={rowPermissions(module)} {...boxProps} /></td>
        <td>
          <div className="row-between">
            {module.moduleName}
            {special.length > 0 && (
              <button type="button" className="btn btn-link" aria-expanded={open} aria-label={`More permissions of ${module.moduleName}`} onClick={() => setOpen(!open)}>
                More ({held}/{special.length}) {open ? '▴' : '▾'}
              </button>
            )}
          </div>
        </td>
        {ACTIONS.map(([action, title]) => {
          const mine = module.permissions.filter((p) => p.action === action);
          return (
            <td key={action} className="matrix-check">
              {mine.map((p) => (
                <PermissionBox key={p.permissionCode} permission={p} {...boxProps}
                  label={`${title} ${module.moduleName}${mine.length > 1 ? `: ${p.permissionName}` : ''}`} />
              ))}
            </td>
          );
        })}
      </tr>
      {open && (
        <tr>
          <td />
          <td colSpan={ACTIONS.length + 1}>
            <div className="matrix-more">
              {special.map((p) => (
                <label key={p.permissionCode} className="switch">
                  <PermissionBox permission={p} {...boxProps} />
                  {p.permissionName}
                </label>
              ))}
            </div>
          </td>
        </tr>
      )}
    </tbody>
  );
}

/** `hidden` are codes the role holds that the matrix does not list (inactive); they are kept on save. */
function Editor({ initial, hidden, onDirty }) {
  const [matrix, setMatrix] = useState(initial);
  const [saved, setSaved] = useState(() => new Set(assignedCodes(initial)));
  const [selected, setSelected] = useState(saved);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const dispatch = useAppDispatch();
  const dirty = !sameSet(saved, selected);
  useEffect(() => {
    onDirty(dirty);
    return () => onDirty(false);
  }, [dirty, onDirty]);

  const readOnly = !matrix.editable;
  const toggle = (codes, on) => setSelected((current) => {
    const next = new Set(current);
    codes.forEach((c) => (on ? next.add(c) : next.delete(c)));
    return next;
  });

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      // Permissions the matrix shows as not selectable (a global permission on a project role, a ticket create or
      // edit permission on an admin role) cannot be held by this role. A role that still has one from older data
      // would make the backend refuse the whole save, so they are left out and the backend removes them.
      const selectable = new Set(matrix.modules.flatMap(permissionsOf).filter((p) => p.selectable).map((p) => p.permissionCode));
      const permissionCodes = [...[...selected].filter((c) => selectable.has(c)), ...hidden];
      const result = await roleApi.saveMatrix({ roleId: matrix.roleId, permissionCodes });
      const codes = new Set(assignedCodes(result));
      setMatrix(result);
      setSaved(codes);
      setSelected(codes);
      toast.success(`Permissions of ${result.roleName} saved`);
      // The administrator may have changed one of their own roles.
      void dispatch(reloadSession());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const boxProps = { selected, disabled: saving, onChange: toggle };

  return (
    <>
      {readOnly && <div className="mb"><Alert type="warning">{matrix.readOnlyReason}</Alert></div>}
      {!readOnly && matrix.affectsAllProjects && (
        <div className="mb"><Alert>This is a project role. A change applies to every project that uses it.</Alert></div>
      )}

      <MatrixTable>
        {matrix.modules.map((module) => <ModuleRow key={module.moduleCode} module={module} {...boxProps} />)}
      </MatrixTable>

      {error && <div className="mb"><Alert type="error">{error}</Alert></div>}
      {!readOnly && (
        <div className="row-end">
          {dirty && <span className="muted small" role="status">Unsaved changes</span>}
          <Button disabled={!dirty || saving} onClick={() => { setSelected(saved); setError(null); }}>Cancel</Button>
          <Button variant="primary" disabled={!dirty || saving} onClick={save}>{saving ? 'Saving…' : 'Save Permissions'}</Button>
        </div>
      )}
    </>
  );
}

function RoleMatrix({ roleId, onDirty }) {
  const state = useAsync(async () => {
    const [matrix, assigned] = await Promise.all([roleApi.matrix(roleId), roleApi.assigned(roleId)]);
    const listed = new Set(matrix.modules.flatMap(permissionsOf).map((p) => p.permissionCode));
    return { matrix, hidden: assigned.filter((c) => !listed.has(c)) };
  }, [roleId]);
  return <Loadable state={state}>{({ matrix, hidden }) => <Editor initial={matrix} hidden={hidden} onDirty={onDirty} />}</Loadable>;
}

export function PermissionsPage() {
  const roles = useAsync(() => roleApi.list(), []);
  const [params, setParams] = useSearchParams();
  const roleId = Number(params.get('roleId')) || null;
  const [pending, setPending] = useState(undefined);
  const dirty = useRef(false);
  const onDirty = useCallback((value) => { dirty.current = value; }, []);
  const show = (id) => setParams(id ? { roleId: id } : {}, { replace: true });
  return (
    <>
      <div className="card">
        <header className="permission-head">
          <h1><SidebarIcon name="key" size={18} />Permission</h1>
          <nav className="crumbs" aria-label="Breadcrumb"><Link to="/dashboard">Dashboard</Link><span>Permission</span></nav>
        </header>
        <div className="card-body">
          <Loadable state={roles}>{(list) => (
            <>
              <div className="permission-role mb">
                <TextField label="Select Role" required value={roleId ?? ''} placeholderOption="Choose a role"
                  options={list.map((r) => ({ value: r.id, label: r.code }))}
                  onChange={(e) => {
                    const id = Number(e.target.value) || null;
                    if (dirty.current) setPending(id);
                    else show(id);
                  }} />
              </div>
              {roleId ? <RoleMatrix key={roleId} roleId={roleId} onDirty={onDirty} /> : (
                <MatrixTable>
                  <tbody><tr><td colSpan={ACTIONS.length + 2} className="matrix-empty muted">Select a role to see and change its permissions.</td></tr></tbody>
                </MatrixTable>
              )}
            </>
          )}</Loadable>
        </div>
      </div>
      {pending !== undefined && (
        <ConfirmDialog title="Discard unsaved changes?" confirmLabel="Discard" message="Your changes to this role have not been saved."
          onClose={() => setPending(undefined)} onConfirm={async () => { dirty.current = false; show(pending); setPending(undefined); }} />
      )}
    </>
  );
}
