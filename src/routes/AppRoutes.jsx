import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { MainLayout } from '../components/MainLayout';
import { LoadingState } from '../components/States';
import { LoginPage } from '../features/auth/LoginPage';
import { HomeRedirect, ProjectSelectPage } from '../features/projects/ProjectSelectPage';
import { NotFoundPage } from '../pages/StatusPages';
import { useAppSelector } from '../store';
import { ANY_TICKET_VIEW } from '../utils/permissions';
import { ProjectScope, RequireAuth, RequirePermission } from './guards';

const page = (load, name) => lazy(async () => ({ default: (await load())[name] }));

const ProjectDashboard = page(() => import('../features/dashboard/ProjectDashboard'), 'ProjectDashboard');
const GlobalDashboard = page(() => import('../features/dashboard/GlobalDashboard'), 'GlobalDashboard');
const TicketListPage = page(() => import('../features/tickets/TicketListPage'), 'TicketListPage');
const CreateTicketPage = page(() => import('../features/tickets/CreateTicketPage'), 'CreateTicketPage');
const TicketDetailPage = page(() => import('../features/tickets/TicketDetailPage'), 'TicketDetailPage');
const WorklogsPage = page(() => import('../features/worklogs/WorklogsPage'), 'WorklogsPage');
const MembersPage = page(() => import('../features/projects/ProjectPages'), 'MembersPage');
const ProjectDetailPage = page(() => import('../features/projects/ProjectPages'), 'ProjectDetailPage');
const ProjectListPage = page(() => import('../features/projects/ProjectListPage'), 'ProjectListPage');
const ProjectCreatePage = page(() => import('../features/projects/ProjectPages'), 'ProjectCreatePage');
const MemberAddPage = page(() => import('../features/projects/ProjectPages'), 'MemberAddPage');
const AdminMemberAddPage = page(() => import('../features/projects/ProjectPages'), 'AdminMemberAddPage');
const UserCreatePage = page(() => import('../features/users/UsersPage'), 'UserCreatePage');
const RoleCreatePage = page(() => import('../features/roles/RolesPage'), 'RoleCreatePage');
const WorklogCreatePage = page(() => import('../features/worklogs/WorklogCreatePage'), 'WorklogCreatePage');
const UsersPage = page(() => import('../features/users/UsersPage'), 'UsersPage');
const CustomersPage = page(() => import('../features/customers/CustomersPage'), 'CustomersPage');
const CustomerDetailPage = page(() => import('../features/customers/CustomerDetailPage'), 'CustomerDetailPage');
/** Groups used to live under a customer. Old links go to the project-level group page. */
function RedirectOldGroup() {
  const { projectId, groupId } = useParams();
  return <Navigate to={`/projects/${projectId}/application-groups/${groupId}`} replace />;
}
const ApplicationGroupsPage = page(() => import('../features/customers/ApplicationGroupsPage'), 'ApplicationGroupsPage');
const GroupPage = page(() => import('../features/customers/GroupPage'), 'GroupPage');
const ApplicationsPage = page(() => import('../features/customers/ApplicationsPage'), 'ApplicationsPage');
const SupportAssignmentsPage = page(() => import('../features/customers/SupportAssignmentsPage'), 'SupportAssignmentsPage');
const RolesPage = page(() => import('../features/roles/RolesPage'), 'RolesPage');
const PermissionsPage = page(() => import('../features/roles/RolesPage'), 'PermissionsPage');
const ReportsPage = page(() => import('../features/reports/ReportsPage'), 'ReportsPage');
const NotificationsPage = page(() => import('../features/notifications/NotificationsPage'), 'NotificationsPage');
const ProfilePage = page(() => import('../pages/ProfilePage'), 'ProfilePage');
const SettingsPage = page(() => import('../pages/SettingsPage'), 'SettingsPage');
const AuditLogsPage = page(() => import('../pages/AuditLogsPage'), 'AuditLogsPage');

/** /reports and similar shortcuts resolve to the selected project. */
function ToProject({ section }) {
  const id = useAppSelector((s) => s.project.selectedId);
  return <Navigate to={id ? `/projects/${id}/${section}` : '/select-project'} replace />;
}

function DashboardEntry() {
  const canViewCentral = useAppSelector((s) =>
    s.auth.me?.globalPermissions.includes('REPORT_CENTRALIZED'),
  );
  return canViewCentral ? <GlobalDashboard /> : <HomeRedirect />;
}

const guarded = (any, path, element) => (
  <Route key={path} element={<RequirePermission any={any} />}>
    <Route path={path} element={element} />
  </Route>
);

export function AppRoutes() {
  return (
    <Suspense fallback={<LoadingState />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route element={<MainLayout />}>
            <Route index element={<HomeRedirect />} />
            <Route path="select-project" element={<ProjectSelectPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="reports" element={<ToProject section="reports" />} />
            <Route path="dashboard" element={<DashboardEntry />} />
            {guarded(['PROJECT_MANAGE'], 'projects', <ProjectListPage />)}
            {guarded(['PROJECT_MANAGE'], 'admin/projects/:id', <ProjectDetailPage />)}
            {guarded(['PROJECT_MANAGE'], 'admin/projects/new', <ProjectCreatePage />)}
            {guarded(['PROJECT_MANAGE'], 'admin/projects/:id/members/new', <AdminMemberAddPage />)}
            {guarded(['USER_MANAGE'], 'admin/users/new', <UserCreatePage />)}
            {guarded(['ROLE_MANAGE'], 'admin/roles/new', <RoleCreatePage />)}
            {guarded(['USER_MANAGE'], 'admin/users', <UsersPage />)}
            {guarded(['ROLE_MANAGE'], 'admin/roles', <RolesPage manage />)}
            {guarded(['ROLE_MANAGE'], 'admin/permissions', <PermissionsPage />)}
            {guarded(['AUDIT_VIEW'], 'admin/audit-logs', <AuditLogsPage />)}

            <Route path="projects/:projectId" element={<ProjectScope />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<ProjectDashboard />} />
              {guarded(ANY_TICKET_VIEW, 'tickets', <TicketListPage key="all" view="all" />)}
              {guarded(ANY_TICKET_VIEW, 'tickets/:ticketId', <TicketDetailPage />)}
              {guarded(['TICKET_ASSIGN_SELF', 'TICKET_ASSIGN_OTHERS'], 'tickets/unassigned', <TicketListPage key="unassigned" view="unassigned" />)}
              {guarded(['TICKET_BE_ASSIGNED'], 'tickets/assigned-to-me', <TicketListPage key="mine" view="mine" />)}
              {['incidents', 'problems', 'enhancements'].map((view) =>
                guarded(ANY_TICKET_VIEW, view, <TicketListPage key={view} view={view} />))}
              {guarded(['TICKET_CREATE_INCIDENT'], 'incidents/new', <CreateTicketPage key="i" type="INCIDENT" />)}
              {guarded(['TICKET_CREATE_PROBLEM'], 'problems/new', <CreateTicketPage key="p" type="PROBLEM" />)}
              {guarded(['TICKET_CREATE_ENHANCEMENT'], 'enhancements/new', <CreateTicketPage key="e" type="ENHANCEMENT" />)}
              {guarded(['WORKLOG_VIEW', 'WORKLOG_CREATE'], 'worklogs', <WorklogsPage />)}
              {guarded(['CUSTOMER_VIEW'], 'customers', <CustomersPage />)}
              {guarded(['CUSTOMER_VIEW'], 'customers/:customerId', <CustomerDetailPage />)}
              {guarded(['APPLICATION_GROUP_VIEW'], 'application-groups', <ApplicationGroupsPage />)}
              {guarded(['APPLICATION_GROUP_VIEW'], 'application-groups/:groupId', <GroupPage />)}
              <Route path="customers/:customerId/groups/:groupId" element={<RedirectOldGroup />} />
              {guarded(['APPLICATION_VIEW'], 'applications', <ApplicationsPage />)}
              {guarded(['APPLICATION_GROUP_SUPPORT_VIEW'], 'support-assignments', <SupportAssignmentsPage />)}
              {guarded(['MEMBER_VIEW'], 'members', <MembersPage />)}
              {guarded(['MEMBER_MANAGE'], 'members/new', <MemberAddPage />)}
              {guarded(['WORKLOG_CREATE'], 'tickets/:ticketId/worklogs/new', <WorklogCreatePage />)}
              {guarded(['MEMBER_MANAGE'], 'roles', <RolesPage manage={false} />)}
              {guarded(['REPORT_VIEW'], 'reports', <ReportsPage />)}
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
