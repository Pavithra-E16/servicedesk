// Display-only permission logic. The backend authorizes every request; this just avoids showing
// actions that would be refused.

/**
 * Staff (administrators see every ticket, developers those of their support groups) as opposed to
 * business users, who only see what they created.
 */
export const STAFF_TICKET_VIEW = ['TICKET_VIEW_ALL', 'TICKET_VIEW_GROUP'];
export const ANY_TICKET_VIEW = [...STAFF_TICKET_VIEW, 'TICKET_VIEW_OWN'];

/** Which tickets the lists contain for this user. */
export const ticketScope = (can) => (STAFF_TICKET_VIEW.some(can) ? 'All tickets' : 'My tickets');

/** Same rule as the backend's AccessService: project permissions plus global ones. */
export function effectivePermissions(me, projectId) {
  if (!me) return new Set();
  const project = me.projects.find((p) => p.projectId === projectId);
  return new Set([...me.globalPermissions, ...(project?.permissions ?? [])]);
}

export const hasAny = (granted, required) => !required || required.length === 0 || required.some((p) => granted.has(p));

/**
 * Which workflow buttons to offer for a ticket's current state. Reopen deliberately ignores the
 * 24-hour deadline: only the backend decides whether the window is still open.
 */
const CREATE_PERMISSION = { INCIDENT: 'TICKET_CREATE_INCIDENT', PROBLEM: 'TICKET_CREATE_PROBLEM', ENHANCEMENT: 'TICKET_CREATE_ENHANCEMENT' };

export function ticketActions(ticket, granted, userId) {
  const { status } = ticket;
  const open = status !== 'RESOLVED' && status !== 'CLOSED';
  const mine = ticket.createdBy?.id === userId;
  return {
    // "Assign to me" also requires being an assignable developer in the project.
    assignToMe: open && !ticket.assignedTo && granted.has('TICKET_ASSIGN_SELF') && granted.has('TICKET_BE_ASSIGNED'),
    assign: open && !ticket.assignedTo && granted.has('TICKET_ASSIGN_OTHERS'),
    reassign: open && !!ticket.assignedTo && granted.has('TICKET_ASSIGN_OTHERS'),
    startWork: status === 'ASSIGNED' && granted.has('TICKET_STATUS_UPDATE'),
    resolve: status === 'IN_PROGRESS' && granted.has('TICKET_RESOLVE'),
    reopen: status === 'RESOLVED' && (granted.has('TICKET_REOPEN') || (mine && granted.has('TICKET_REOPEN_OWN'))),
    remove: granted.has('TICKET_DELETE'),
    // The creator may edit while NEW only while they can still create that type of ticket; admins no longer can.
    edit: status !== 'CLOSED' && (granted.has('TICKET_UPDATE') || (mine && status === 'NEW' && granted.has(CREATE_PERMISSION[ticket.type]))),
  };
}

/** Developers and business users only look things up there, so for them the section is called "Applications". */
export const customerSection = (can) => (can('CUSTOMER_UPDATE') ? 'Customer Management' : 'Applications');
