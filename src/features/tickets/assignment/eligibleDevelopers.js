import { memberApi } from '../../../services/memberService';
import { roleApi } from '../../../services/roleService';

/**
 * There is no "assignable developers" endpoint, so this applies the backend's own rule to the member
 * list: active users holding a project role that grants TICKET_BE_ASSIGNED. The backend re-checks.
 */
export async function eligibleDevelopers(projectId) {
  const [members, roles] = await Promise.all([memberApi.list(projectId), roleApi.list()]);
  const assignable = new Set(roles.filter((r) => r.permissions.includes('TICKET_BE_ASSIGNED')).map((r) => r.code));
  return members.filter((m) => m.active && m.roles.some((r) => assignable.has(r.role)));
}
