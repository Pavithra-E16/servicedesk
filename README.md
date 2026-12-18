# Service Desk – frontend

One React application for incident, problem and enhancement management across multiple projects.
Backend: the Spring Boot project in `D:\projects\ticketmanagement -Backend\ticketmanagement`.

Stack: React 19 (JavaScript), Vite 7, plain CSS, Redux Toolkit, React Router 7, Axios,
React Hook Form with Zod, Day.js, jsPDF and write-excel-file for exports, Vitest.
No CSS framework or icon library.

## Run

```powershell
npm install
npm run dev           # http://localhost:5173 (development)
npm test
npm run build:stage   # staging build in dist/
npm run build         # production build in dist/
```

Start the backend first (see its README).

## API base URLs

All three are in [src/constants/config.js](src/constants/config.js). Set the real staging and
production URLs there, and add the frontend's address to `CORS_ALLOWED_ORIGINS` on the backend.
The web host must serve `index.html` for unknown paths.

## Layout

| Path | Contents |
|---|---|
| `src/styles.css` | The one stylesheet; colours and spacing are variables at the top |
| `src/components` | Reusable components: layout, table, forms, modal, toast, charts, badges |
| `src/services` | One file per API area, plus the Axios client (token refresh, `X-Project-Id`) |
| `src/constants` | API URLs, statuses, priorities, upload limits |
| `src/features`, `src/pages` | Screens |
| `src/store` | Session, selected project, ticket filters, unread notifications |
| `src/config/menu.js` | Permission-based menu |
| `src/routes` | Routes and guards |

## How it works

- **Authorization** is the backend's job. The UI only hides what would be refused, using the
  permissions from `/auth/me`. No screen checks role names.
- **Project context** comes from the URL (`/projects/:projectId/...`). Pages remount on a switch.
- **Tokens:** the access token is held in memory; the refresh token is in `sessionStorage`.
- **Exports:** ticket and worklog exports need the `REPORT_EXPORT` permission. Ticket Excel files
  come from the backend; other files are built in the browser from the columns shown (up to 5000 rows).
  PDF files use a built-in font that cannot draw non-Latin scripts.

## Limits that come from the backend API

| Wanted | Current behaviour | Backend change that would fix it |
|---|---|---|
| Refresh token in an HttpOnly cookie | `sessionStorage` | Set and read a cookie in `/auth/*` |
| Project admins adding existing users | Must type the user ID | A user lookup for `MEMBER_MANAGE` |
| Activate or deactivate a membership | Remove only | Membership status endpoint |
| Read a user's global roles | "Replace global roles" with a warning | `GET /users/{id}/global-roles` |
| Project activity feed | Dashboard shows your own notifications | An activity endpoint |
| "Updated" column in ticket lists | Omitted | Add `updatedDate` to `TicketSummary` |
| Ticket number in worklog lists | Link to the ticket | Add `ticketNumber` to worklog responses |
| Global trends and workload | Notice on the global dashboard | Extend `/reports/centralized` |

Duplicating a browser tab ends the session, because the backend treats a reused refresh token as theft.
