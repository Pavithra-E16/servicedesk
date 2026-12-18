import {
  ANY_TICKET_VIEW,
  STAFF_TICKET_VIEW,
  customerSection,
} from "../utils/permissions";

// A menu entry is either a page (path) or a main menu with submenus (items).
// `any`: visible when the user has one of these. `not`: hidden when the user has one of these.
// `project`: the path is relative to /projects/:projectId.
export const MENU = [
  {
    label: "Dashboard",
    icon: "dashboard",
    path: "dashboard",
    project: true,
    any: ["PROJECT_VIEW"],
  },
  {
    label: "Administration",
    icon: "building",
    items: [
      {
        label: "Global Dashboard",
        icon: "chart",
        path: "/dashboard",
        any: ["REPORT_CENTRALIZED"],
      },
      {
        label: "Project Management",
        icon: "building",
        path: "/projects",
        any: ["PROJECT_MANAGE"],
      },
      {
        label: "User Management",
        icon: "users",
        path: "/admin/users",
        any: ["USER_MANAGE"],
      },
      {
        label: "Role Management",
        icon: "shield",
        path: "/admin/roles",
        any: ["ROLE_MANAGE"],
      },
      {
        label: "Permissions",
        icon: "key",
        path: "/admin/permissions",
        any: ["ROLE_MANAGE"],
      },
      {
        label: "Audit Logs",
        icon: "list",
        path: "/admin/audit-logs",
        any: ["AUDIT_VIEW"],
      },
    ],
  },
  {
    label: "Tickets",
    icon: "ticket",
    items: [
      {
        label: "All Tickets",
        icon: "list",
        path: "tickets",
        project: true,
        any: STAFF_TICKET_VIEW,
      },
      {
        label: "My Tickets",
        icon: "list",
        path: "tickets",
        project: true,
        any: ["TICKET_VIEW_OWN"],
        not: STAFF_TICKET_VIEW,
      },
      {
        label: "Unassigned Tickets",
        icon: "inbox",
        path: "tickets/unassigned",
        project: true,
        any: ["TICKET_ASSIGN_SELF", "TICKET_ASSIGN_OTHERS"],
      },
      {
        label: "My Assigned Tickets",
        icon: "check",
        path: "tickets/assigned-to-me",
        project: true,
        any: ["TICKET_BE_ASSIGNED"],
      },
      {
        label: "Incidents",
        icon: "warning",
        path: "incidents",
        project: true,
        any: ANY_TICKET_VIEW,
      },
      {
        label: "Problems",
        icon: "help",
        path: "problems",
        project: true,
        any: ANY_TICKET_VIEW,
      },
      {
        label: "Enhancements",
        icon: "star",
        path: "enhancements",
        project: true,
        any: ANY_TICKET_VIEW,
      },
    ],
  },
  {
    label: "Customer Management",
    labelFor: customerSection,
    icon: "support",
    items: [
      {
        label: "Customers",
        icon: "building",
        path: "customers",
        project: true,
        any: ["CUSTOMER_VIEW"],
      },
      {
        label: "Application Groups",
        icon: "list",
        path: "application-groups",
        project: true,
        any: ["APPLICATION_GROUP_VIEW"],
      },
      {
        label: "Applications",
        icon: "list",
        path: "applications",
        project: true,
        any: ["APPLICATION_VIEW"],
      },
      {
        label: "Support Assignments",
        icon: "users",
        path: "support-assignments",
        project: true,
        any: ["APPLICATION_GROUP_SUPPORT_VIEW"],
      },
    ],
  },
  {
    label: "Worklogs",
    icon: "clock",
    path: "worklogs",
    project: true,
    any: ["WORKLOG_VIEW", "WORKLOG_CREATE"],
  },
  {
    label: "Project Setup",
    icon: "gear",
    items: [
      {
        label: "Project Members",
        icon: "users",
        path: "members",
        project: true,
        any: ["MEMBER_VIEW"],
      },
      {
        label: "Project Roles",
        icon: "shield",
        path: "roles",
        project: true,
        any: ["MEMBER_MANAGE"],
      },
    ],
  },
  {
    label: "Reports",
    icon: "chart",
    path: "reports",
    project: true,
    any: ["REPORT_VIEW"],
  },
  {
    label: "Account",
    icon: "user",
    items: [
      { label: "Notifications", icon: "bell", path: "/notifications" },
      { label: "Profile", icon: "user", path: "/profile" },
    ],
  },
];

/** The entries this user may see, with project paths resolved. Empty main menus are dropped. */
export function visibleMenu(granted, projectId) {
  const allowed = (i) =>
    (!i.project || projectId != null) &&
    (!i.any || i.any.some((p) => granted.has(p))) &&
    !i.not?.some((p) => granted.has(p));
  const resolve = (i) =>
    i.project ? { ...i, path: `/projects/${projectId}/${i.path}` } : i;
  return MENU.flatMap((entry) => {
    if (!entry.items) return allowed(entry) ? [resolve(entry)] : [];
    const items = entry.items.filter(allowed).map(resolve);
    const label = entry.labelFor?.((p) => granted.has(p)) ?? entry.label;
    return items.length ? [{ ...entry, label, items }] : [];
  });
}
