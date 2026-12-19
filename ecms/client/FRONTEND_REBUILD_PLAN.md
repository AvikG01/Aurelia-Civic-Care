# ECMS Frontend Rebuild Plan (Phase 1 Architecture & Audit)

> **Scope & Constraint Notice:**  
> This document defines the complete frontend redesign and rebuild architecture for `ecms/client/` **without modifying any files inside `ecms/server/`**. All API contracts, request payloads, response structures, and edge-case workarounds below are verified directly against `ecms/server/routes/api/*.js`, `ecms/server/middleware/auth.js`, `ecms/server/models/*.js`, and `ecms/client/src/data/api.js`.  
> **Status:** Phase 1 Complete — Awaiting confirmation before Phase 2 UI implementation begins.

---

## 1. Executive Summary & Codebase Audit

### 1.1 Backend Reality Check (`ecms/server/`)
The backend runs Express + Mongoose on `REACT_APP_BackEndHost` (`http://localhost:5001` in `ecms/client/.env.local`), exposing 4 route groups in `ecms/server/index.js`:
- `/api/auth` (`routes/api/auth.js`)
- `/api/user` (`routes/api/user.js`)
- `/api/schedule` (`routes/api/schedule.js`)
- `/api/invoice` (`routes/api/invoice.js`)

> **Dead/Unused Endpoints in Legacy `ecms/client/src/data/api.js`:**  
> The legacy `api.js` defines `caregiver.*` (`/api/caregiver/*`), `schedule.updateSchedule`, `schedule.showSchedule`, and `authenticate.verifyAcct` / `passwordReset` / `forgotPassword` / `logout`. **None of these routes exist in `ecms/server/index.js` or `ecms/server/routes/api/`.** They must be removed from the new service layer. (`routes/api/service.js` exists in `ecms/server` but is not mounted in `ecms/server/index.js`.)

### 1.2 Critical Backend Quirks the New Frontend Must Handle Client-Side
Because `ecms/server/` cannot be edited, the new frontend service/hook layer must gracefully absorb these exact server behaviors:

1. **Raw JWT in `Authorization` Header (No `Bearer ` Prefix):**
   - `middleware/auth.js` reads `const token = req.headers.authorization;` and passes it straight to `jwt.verify(token, process.env.jwtSecret)`.
   - **Frontend Rule:** Axios request interceptor must set `Authorization: token` (raw JWT), never `Bearer ${token}`.
2. **Soft Auth Failures Return HTTP `200`:**
   - `middleware/auth.js` (`auth`) returns HTTP `200` with `{ status: false, msg: "No token, authorization denied" }` or `{ status: false, msg: "token is not valid" }` instead of HTTP `401`.
   - **Frontend Rule:** Axios response interceptor must treat `response.data?.status === false` with auth-failure messages (or missing `email`/`_id` on `/api/auth/user`) as an expired/invalid session and trigger logout/redirect to `/login`.
3. **Inconsistent `/api/user/loggedIn` Return Types:**
   - Returns `false` (boolean) if no token, `{ status: false }` (object) if JWT invalid, or `true` (boolean) if valid.
   - **Frontend Rule:** Normalize in `authService.checkSession()` to a strict boolean (`response.data === true`).
4. **`GET /api/user/get_counts/:email` Always Returns `contracts: 0`:**
   - In `routes/api/user.js:212-213`, `let client = await Users.find({ email });` returns an **array**, so `client?.Contracts?.length` evaluates to `undefined` -> `0`.
   - **Frontend Rule:** For `caregiver` and `client` dashboards, derive contract count directly from `userDetail.Contracts?.length` (or `userService.getUserByEmail(email)`), while still calling `GET /api/user/get_counts/:email` for `invoices` count (or computing from `invoiceService.getByEmail(email)`).
5. **Backend Search & Pagination Limitations:**
   - `GET /api/user/show_users/:role`, `show_all_users`, `show_all_schedules`, `show_invoices`, and `show_invoice/:email` accept `?current=<page>` (10 items/page; default limit `100` when `current` is omitted), **ignore** `?search`, and return `count: items.length` (page length, not total DB count).
   - `GET /api/user/show_all_contracts` ignores both `current` and `search` and returns all users plus `{ noContracts, valid, expired }`.
   - **Frontend Rule:** Fetch without `current` (up to 100 records) or handle client-side search/filtering/sorting/pagination cleanly in custom hooks so search and total counts are accurate.
6. **`POST /api/schedule/add_schedule` Constraints & Duplicate Bug:**
   - Requires **exactly 7 active caregivers** (`role: "caregiver"`, `status: "active"`), otherwise returns HTTP `400` `{ status: false, msg: "Ensure 7 staffs are active" }`.
   - Contains no `auth` middleware on the server; frontend must strictly restrict access to `admin` role.
   - If a schedule already exists for `{ week, start_date: first }`, the server hits a bug (`Users.findByIdAndUpdate(found._id, found)`) and returns `{ status: true, data: {} }` without saving.
   - **Frontend Rule:** Pre-check active caregiver count (show `X / 7 active caregivers ready` banner + link to Caregivers page if `!== 7`), and warn/prevent duplicate `{ week, start_date }` generation in the UI.
7. **`PATCH /api/user/update_user/:id` Password & Response Nuances:**
   - Uses `req.body` directly; sending `password: ""` would hash an empty string. Never include `password` unless the user explicitly enters a new non-empty password.
   - Strip immutable fields (`_id`, `__v`, `date_created`) before sending `PATCH` payloads.
   - Returns `{ status: true, message: "Profile Updated" }` without the updated user object — re-fetch user profile (`GET /api/auth/user` or `GET /api/user/show_user_by_email/:email`) after update.
8. **`PATCH /api/invoice/update_invoice` Body Contract:**
   - Expects `{ _id, ...fieldsToUpdate }` in the request body (not `/:id` in the URL path).
9. **Public Registration (`POST /api/user/add_user`) Validation:**
   - Server requires `{ first_name, last_name, email, dob, role, address, phone, password }` (`!== undefined`), checks duplicate `email`, hashes password, and returns `{ msg, status: true, data: newUser }`.
   - `role` should be constrained in any public sign-up UI (or kept admin-provisioned — see Section 3.1).

### 1.3 Key Defects Identified in Existing `ecms/client/src/`
- **Broken Router (`Router.js`):** `<Switch>` wraps `<React.Fragment>` around `renderRoleRoute()`, breaking Switch child matching; unconditional `<Redirect to={defaultPath} />` fires incorrectly; authenticated users visiting `/` or `/login` aren't redirected to their portal.
- **Auth Race Conditions (`AuthContext.js` & `Login.js`):**
  - `Login.js` calls `getLoggedIn()` (which does not `await` `Axios.get(authenticate.getUserData)`) and immediately hardcodes `history.push("/admin/dashboard")` even for `caregiver` and `client` users.
  - `AuthContext.js` calls `setIsLoading(false)` before `getUserData` completes and has a broken boolean guard (`loggedIn !== undefined || loggedIn !== false` is always `true`).
  - `Register.js` is unrouted and sends `{ name, ... }` instead of `{ first_name, last_name, dob, role, ... }`.
- **Severe Component Duplication & Monoliths:**
  - `views/admin/CareGiver.js` (1,058 lines) and `views/admin/Client.js` (1,217 lines) duplicate form/table/pagination/notification logic and use inline `mode` state (`"all" | "add" | "view"`) instead of clean sub-views/drawers.
  - `views/caregiver/Contract.js` & `views/client/Contract.js` are near-identical copies with a broken `"Renew?"` button that sets `mode = "add"` even though no `"add"` view exists.
  - `views/caregiver/Invoice.js` & `views/client/Invoice.js` are identical copies.
  - `views/client/User.js` reads `profile?.NextOfKin?.other` instead of `profile?.Medical?.others`.
  - `views/admin/User.js` has `<Button type="submit" onClick={editProfile}>` without `onSubmit` on `<Form>` and passes the entire `profile` object including `_id`.
  - `views/admin/Dashboard.js` imports and mounts `views/caregiver/Schedule.js` directly; `Upcoming Events` stat card renders `:` as a placeholder.
- **Styling & Dependency Bloat:** Mixes Bootstrap 5, Reactstrap, React-Bootstrap, Paper Dashboard SCSS, Tailwind v2 + `twin.macro` + `styled-components`, `perfect-scrollbar` (re-initialized on every render due to missing `useEffect` dependency array), `react-modal`, `react-notification-alert`, and `react-toastify`.

---

## 2. Verified Backend API Contracts (`REACT_APP_BackEndHost`)

Base URL: `process.env.REACT_APP_BackEndHost` (`http://localhost:5001`)  
Auth Header (where **Auth Required = Yes**): `Authorization: <jwt_token>`

### 2.1 Auth Endpoints
| Method & Path | Auth | Request Contract | Success Response | Error / Edge Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST /api/auth` | No | Body: `{ email: string, password: string }` | `200`: `{ auth: true, token: string }` | `400`: `{ msg: 'Please enter all fields', auth: false }`<br>`401`: `{ msg: 'User Does Not Exist' \| 'Invalid Credentails', auth: false }`<br>`500`: `{ msg, auth: false }` |
| `GET /api/auth/user` | Yes | Header: `Authorization` | `200`: `User` object (without `password`) | `200`: `{ status: false, msg: 'No token...' \| 'token is not valid' }` |
| `GET /api/user/loggedIn` | Soft | Header: `Authorization` | `200`: `true` | `200`: `false` \| `{ status: false }` |

### 2.2 Users & Contracts Endpoints
| Method & Path | Auth | Request Contract | Success Response | Error / Edge Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST /api/user/add_user` | No | Body: `{ first_name, last_name, email, dob, role, address, phone, password, status?, staff_type?, Medical?, NextOfKin?, EmergencyContact?, Contracts? }` | `200`: `{ msg: 'Account created successfuly!', status: true, data: User }` | `400`: `{ msg: 'Some fields are empty!' \| 'User Already Exist' \| err }`<br>`500`: `{ msg: 'Account Not Created!' }` |
| `PATCH /api/user/update_user/:id` | Yes | Params: `id` (Mongo `_id`)<br>Body: Partial `User` fields (`Contracts`, `Medical`, `NextOfKin`, `EmergencyContact`, `status`, `staff_type`, optional non-empty `password`, etc.) | `200`: `{ status: true, message: 'Profile Updated' }` | `400`: `{ status: false, error: 'Problem with the update query' }`<br>`200`: `{ msg: err }` (on catch) |
| `GET /api/user/show_users/:role` | Yes | Params: `role` (`'admin' \| 'caregiver' \| 'client'`)<br>Query: `current?` (page number, 10/page; omit for up to 100) | `200`: `{ status: true, data: User[], count: number }` | `400`: `{ msg: err }` \| `{ status: false, error }` |
| `GET /api/user/show_all_users` | Yes | Query: `current?` (omit for up to 100) | `200`: `{ status: true, data: User[], count: number }` | `400`: `{ msg: err }` \| `{ status: false, error }` |
| `GET /api/user/show_all_contracts` | Yes | Auth header only (`current`/`search` ignored by server) | `200`: `{ status: true, data: User[], count: number, noContracts: User[], valid: User[], expired: User[] }` | `400`: `{ msg: err }` \| `{ status: false, error }` |
| `GET /api/user/show_user_by_email/:email` | Yes | Params: `email` | `200`: `{ status: true, data: User }` | `400`: `{ status: false, msg: 'User not found' }` \| `{ msg: err }` |
| `GET /api/user/get_counts` | Yes | Auth header only | `200`: `{ status: true, data: { users: number, contracts: number, clients: number } }` | `400`: `{ status: false \| undefined, msg }` |
| `GET /api/user/get_counts/:email` | Yes | Params: `email` | `200`: `{ status: true, data: { invoices: number, contracts: number } }` *(Note: `contracts` is always `0` on server)* | `400`: `{ msg: err }` |

### 2.3 Schedules Endpoints
| Method & Path | Auth | Request Contract | Success Response | Error / Edge Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST /api/schedule/add_schedule` | No* | Body: `{ first: 'YYYY-MM-DD', last: 'YYYY-MM-DD', week: number \| string }` *(Requires exactly 7 `caregiver` users with `status: 'active'`)* | `200`: `{ status: true, data: Schedule }` *(or `{ status: true, data: {} }` if duplicate `week`+`start_date`)* | `400`: `{ status: false, msg: 'Ensure 7 staffs are active' }`<br>`500`: `{ status: false, msg: err }` |
| `GET /api/schedule/show_all_schedules` | Yes | Query: `current?` (omit for up to 100) | `200`: `{ status: true, data: Schedule[], count: number }` *(sorted `start_date: -1, week: -1`)* | `400`: `{ msg: err }` \| `{ status: false, error }` |

*\*Server omits `auth` middleware on `add_schedule`; UI strictly restricts to `admin`.*

### 2.4 Invoices Endpoints
| Method & Path | Auth | Request Contract | Success Response | Error / Edge Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST /api/invoice/add_invoice` | Yes | Body: `{ email: string, amount: number, description?: string }` | `200`: `{ status: true, message: 'Invoice created successfully.', data: Invoice }` | `200`: `{ status: false, reason: 'Error Creating Invoice' \| 'Server Error' }` |
| `GET /api/invoice/show_invoices` | Yes | Query: `current?` (omit for up to 100) | `200`: `{ status: true, data: Invoice[], count: number }` | `400`: `{ msg: err }` \| `{ status: false, error }` |
| `GET /api/invoice/show_invoice/:email` | Yes | Params: `email`<br>Query: `current?` | `200`: `{ status: true, data: Invoice[], count: number }` | `400`: `{ msg: err }` \| `{ status: false, error }` |
| `PATCH /api/invoice/update_invoice` | Yes | Body: `{ _id: string, email?: string, amount?: number, description?: string }` | `200`: `{ status: true, msg: 'Invoice updated successfully' }` | `400`: `{ status: false, error }` \| `{ msg: err }` |

### 2.5 Data Shapes (Derived from Mongoose Schemas)
- **User:** `{ _id, email, first_name, last_name, dob, role ('admin'|'caregiver'|'client'), description?, address, phone, status ('active'|'in-active'|'on-leave'|'suspended'), staff_type ('Permanent'|'Contract Staff'|'Volunteer'), Medical?: { blood_group?, genotype?, allergy?, others? }, date_created, Contracts: [{ _id, start_date, end_date, description }], NextOfKin?: { name, phone, address, relationship }, EmergencyContact?: { name, phone, address, relationship } }`
- **Schedule:** `{ _id, start_date, end_date, week, schedule: { "0": [{ name, email }], ..., "6": [{ name, email }] } }` (indices `0..6` represent Monday..Sunday, 5 caregivers per day)
- **Invoice:** `{ _id, email, amount, description, date_created }`

---

## 3. Roles, Route Map & Access Control Architecture

### 3.1 Route Protection Model
Replace the broken `Router.js` fragment/redirect logic with explicit route guards in `src/routes/`:
- **`PublicOnlyRoute`:** Used for `/login` (and `/register` if enabled). If `isAuthenticated` is `true`, immediately redirects to `/${user.role}/dashboard`.
- **`ProtectedRoute` (`allowedRoles: Role[]`):**
  - While `isInitializing` is `true`: renders a clean full-screen shell skeleton/spinner.
  - If `!isAuthenticated`: redirects to `/login` with `state: { from: location }`.
  - If `isAuthenticated && !allowedRoles.includes(user.role)`: redirects to `/${user.role}/dashboard` (never traps user on a blank page).
- **Root (`/`) & Fallback (`*`):**
  - `/` renders the rebuilt **Public Landing Page** (with smart CTA: `"Go to Dashboard"` if logged in, `"Sign In"` if logged out).
  - Unmatched routes render a clean `NotFoundPage` with a return link to `/` or `/${user.role}/dashboard`.

### 3.2 Complete Role-to-Route Mapping

#### Public Routes (Unauthenticated + Authenticated Landing)
| Path | Guard | Page Component | Purpose |
| :--- | :--- | :--- | :--- |
| `/` | Public | `LandingPage` | Modern elderly care home landing page, services overview, director spotlight, and portal entry CTA. |
| `/login` | `PublicOnlyRoute` | `LoginPage` | Email/password sign-in, validates credentials, loads user profile, redirects dynamically to `/${role}/dashboard`. |
| `/register` | `PublicOnlyRoute` | `RegisterPage` | Optional client self-registration (`role: 'client'`, full required schema fields: `first_name, last_name, email, dob, phone, address, password`), or disabled via feature flag if admin-only onboarding is preferred. |

#### `admin` Role (`allowedRoles: ['admin']`)
| Path | Legacy Path Alias | Page Component | Capabilities |
| :--- | :--- | :--- | :--- |
| `/admin/dashboard` | `/admin` | `AdminDashboardPage` | System KPIs (`users`, `clients`, `contracts`, active caregivers readiness `X/7`), current week schedule preview, recent contracts status summary. |
| `/admin/caregivers` | `/admin/caregiver` | `CaregiversPage` | Searchable, filterable (by `status`, `staff_type`) caregiver directory, active-count readiness badge (`X/7`), Create Caregiver drawer/page, View & Edit Caregiver detail drawer/page (profile, status, staff type, Next of Kin, Emergency Contact, optional password reset, assigned contracts list). |
| `/admin/clients` | — | `ClientsPage` | Searchable, status-filterable client directory, Create Client modal/page (with Medical, Next of Kin, Emergency Contact), View & Edit Client detail drawer/page (fixes empty contract summary card by displaying client's `Contracts`). |
| `/admin/contracts` | `/admin/contract` | `ContractsPage` | Tabbed contract status view (`All`, `Valid`, `Expired`, `No Contract`), user search, Add/Assign Contract flow (lookup user by email or select from loaded directory, set `start_date`, `end_date`, `description`), View user contract history. |
| `/admin/schedules` | `/admin/schedule` | `SchedulesPage` | Weekly schedule history list, active-caregiver `7/7` readiness check, Generate Weekly Schedule form (auto-computes Monday–Sunday + ISO week number, prevents duplicate week+start_date), 7-day shift roster matrix view. |
| `/admin/invoices` | `/admin/invoice` | `InvoicesPage` | Searchable invoice ledger, Create Invoice flow (lookup user by email or select user, `amount`, `description`), **Edit Invoice** modal (`PATCH /api/invoice/update_invoice` — previously commented out in legacy app!), Printable/Exportable Invoice view (`react-to-print`). |
| `/admin/profile` | `/admin/user-page` | `ProfilePage` | Shared editable profile page (email, phone, name, address, Next of Kin, Emergency Contact, optional new password). |

#### `caregiver` Role (`allowedRoles: ['caregiver']`)
| Path | Legacy Path Alias | Page Component | Capabilities |
| :--- | :--- | :--- | :--- |
| `/caregiver/dashboard` | `/caregiver` | `CaregiverDashboardPage` | Personal KPIs (personal `Contracts.length`, `Invoices` count, this week's assigned shift days count), highlighted "My Shifts This Week" widget. |
| `/caregiver/schedule` | — *(New route; view existed without sidebar link)* | `CaregiverSchedulePage` | Current week + historical weekly schedules, highlighting shifts where the logged-in caregiver (`user.email`) is on duty, plus filter toggle ("My Shifts Only" vs "Full Team Roster"). |
| `/caregiver/contracts` | `/caregiver/contracts` | `MyContractsPage` | Read-only personal employment contract history with valid/expired badges (replaces broken "Renew?" click handler with an informational contact-admin notice/action). |
| `/caregiver/invoices` | `/caregiver/invoices` | `MyInvoicesPage` | Personal payment/invoice statements (`show_invoice/:email`), search/date filter, printable invoice detail modal. |
| `/caregiver/profile` | `/caregiver/user-page` | `ProfilePage` | Personal profile view + self-service edit (`PATCH /api/user/update_user/:id`) for contact info, Next of Kin, and Emergency Contact. |

#### `client` Role (`allowedRoles: ['client']`)
| Path | Legacy Path Alias | Page Component | Capabilities |
| :--- | :--- | :--- | :--- |
| `/client/dashboard` | `/client` | `ClientDashboardPage` | Personal KPIs (active/total `Contracts.length`, `Invoices` count, total billed amount, current contract status & expiry countdown). |
| `/client/contracts` | `/client/contracts` | `MyContractsPage` | Personal care contract history with clear Active/Expired status badges, date range, description, and renewal inquiry notice. |
| `/client/invoices` | `/client/invoices` | `MyInvoicesPage` | Personal billing statements (`show_invoice/:email`), search/filter, printable receipt/invoice view. |
| `/client/profile` | `/client/user-page` | `ProfilePage` | Personal profile, **Medical Summary** (properly mapping `Medical.blood_group`, `genotype`, `allergy`, and `Medical.others` — fixing legacy `NextOfKin.other` bug), Next of Kin, and Emergency Contact (with optional self-service contact editing). |

---

## 4. Exact API-to-Component Data Flows

### 4.1 Authentication & Session Lifecycle
```text
App Mount
  └─▶ AuthProvider -> authService.bootstrapSession()
        ├─ Reads localStorage.getItem('token')
        ├─ If missing -> state: { status: 'unauthenticated', user: null }
        └─ If present -> Axios header Authorization = token
              ├─ GET /api/user/loggedIn
              │    └─ If data !== true -> clear token, state: 'unauthenticated'
              └─ GET /api/auth/user
                   ├─ Valid User (_id & role) -> state: { status: 'authenticated', user }
                   └─ { status: false } -> clear token, state: 'unauthenticated'

LoginPage submit({ email, password })
  └─▶ useAuth().login(email, password)
        ├─ Normalize email (trim + lowercase)
        ├─ POST /api/auth -> { auth: true, token }
        ├─ localStorage.setItem('token', token)
        ├─ GET /api/auth/user -> User (with role)
        └─ Navigate to `/${user.role}/dashboard` (or `location.state.from` if role matches)

TopNavbar Logout Confirm
  └─▶ useAuth().logout()
        ├─ localStorage.removeItem('token')
        ├─ Clear Axios Authorization header
        └─ State: 'unauthenticated' -> Redirect to /login
```

### 4.2 Admin Flows
- **Admin Dashboard (`AdminDashboardPage` -> `useAdminDashboard`):**
  1. `GET /api/user/get_counts` -> populates KPI cards (`users`, `clients`, `contracts`).
  2. `GET /api/user/show_users/caregiver` -> computes active caregiver count (`status === 'active'`) for the `7/7` scheduling readiness indicator.
  3. `GET /api/user/show_all_contracts` -> populates contract status breakdown (`valid.length`, `expired.length`, `noContracts.length`) & recent contracts table.
  4. `GET /api/schedule/show_all_schedules` -> finds current week schedule (`start_date <= today <= end_date`) for the dashboard roster preview.

- **Caregivers & Clients Management (`CaregiversPage` / `ClientsPage` -> `useUsers(role)`):**
  1. **List:** `GET /api/user/show_users/:role` (fetch up to 100) -> client-side search (name, email, phone) + status/staff_type filters + client-side pagination.
  2. **Create:** `POST /api/user/add_user` with `{ ...formValues, role }` -> on `status: true`, prepend/refetch list and close modal/drawer.
  3. **Update:** `PATCH /api/user/update_user/:id` with sanitized payload (strip `_id`, `__v`, `date_created`; omit `password` if blank) -> on `status: true`, refetch `GET /api/user/show_user_by_email/:email` (or refresh list) to ensure state matches persisted DB data.

- **Contracts Management (`ContractsPage` -> `useContracts`):**
  1. **List & Filter Tabs:** `GET /api/user/show_all_contracts` -> stores `{ all: data, valid, expired, noContracts }` -> filtered client-side by tab + search query.
  2. **Assign New Contract:**
     - Lookup target user via `GET /api/user/show_user_by_email/:email` (or pick from already-loaded `all` users dropdown/autocomplete).
     - Append `{ start_date, end_date, description }` to `targetUser.Contracts` array (`[newContract, ...existingContracts]`).
     - Send `PATCH /api/user/update_user/:id` with `{ Contracts: updatedContracts }`.
     - Refetch `GET /api/user/show_all_contracts` so `valid`/`expired`/`noContracts` buckets update cleanly.

- **Schedules Management (`SchedulesPage` -> `useSchedules`):**
  1. **Load Schedules & Readiness:** Parallel `GET /api/schedule/show_all_schedules` + `GET /api/user/show_users/caregiver` (counts `status === 'active'`).
  2. **Generate Weekly Schedule:**
     - Date picker computes `{ first, last, week }` (Monday–Sunday + week number).
     - Client-side guards: block submit if `activeCaregivers.length !== 7` (show clear message) OR if `schedules` already contains an entry with matching `week` and `start_date` (avoids server duplicate-update bug).
     - `POST /api/schedule/add_schedule` with `{ first, last, week }` -> on `status: true` and non-empty `data`, prepend new schedule and select it for immediate roster preview.

- **Invoices Management (`InvoicesPage` -> `useInvoices()`):**
  1. **List:** `GET /api/invoice/show_invoices` -> client-side search (email, description) + sort (newest first) + pagination.
  2. **Create:** Lookup recipient (`GET /api/user/show_user_by_email/:email` or user selector) -> `POST /api/invoice/add_invoice` with `{ email, amount: Number(amount), description }` -> refresh list.
  3. **Edit:** `PATCH /api/invoice/update_invoice` with `{ _id, email, amount: Number(amount), description }` -> refresh list.
  4. **Print/View:** Render structured `InvoicePrintView` with `react-to-print`.

### 4.3 Caregiver & Client Flows
- **Caregiver Dashboard & Schedule (`CaregiverDashboardPage`, `CaregiverSchedulePage`):**
  - `GET /api/user/get_counts/:email` (for `invoices` count) + `userDetail.Contracts.length` (bypassing server `contracts: 0` bug).
  - `GET /api/schedule/show_all_schedules` -> highlights current week & filters shift slots matching `userDetail.email`.
- **Client Dashboard (`ClientDashboardPage`):**
  - `GET /api/user/get_counts/:email` (for `invoices` count) + `GET /api/invoice/show_invoice/:email` (for total billed amount & recent invoices) + `userDetail.Contracts` (for accurate contract count and active/expiring status).
- **Shared My Contracts (`MyContractsPage`):**
  - `GET /api/user/show_user_by_email/:email` -> renders `data.Contracts` with client-side date validation (`start_date <= today <= end_date`).
- **Shared My Invoices (`MyInvoicesPage` -> `useInvoices(userDetail.email)`):**
  - `GET /api/invoice/show_invoice/:email` -> client-side search, sorting, pagination, and printable invoice view.
- **Shared Profile (`ProfilePage` -> `useProfile`):**
  - Reads `userDetail` from `AuthContext`.
  - Updates via `PATCH /api/user/update_user/:id` (sanitized payload, optional password change) -> calls `refreshUser()` (`GET /api/auth/user`) to sync `AuthContext`.

---

## 5. UI/UX Design System & Technical Decisions

1. **Design Direction ("Calm Clinical Warmth"):**
   - Tailored for elderly care administrators, caregivers, and families: high legibility (minimum 14px–16px body text, WCAG AA contrast), generous whitespace, clear status badges (`Active`, `On Leave`, `Suspended`, `Inactive`, `Valid`, `Expired`), and predictable navigation.
   - Color Palette: Deep Sage/Emerald primary (`#1F7A5C`), Slate/Charcoal text (`#1E293B`), Warm Off-White canvas (`#F8FAFC`), crisp white cards (`#FFFFFF`) with subtle `1px solid #E2E8F0` borders, and semantic status pills.
2. **Styling Consolidation:**
   - Standardize on **Tailwind CSS** (upgraded or cleanly configured utility classes + CSS custom properties in `src/styles/`) for all rebuilt views and components, phasing out the conflicting Paper Dashboard SCSS + Bootstrap + Reactstrap + `twin.macro` + `styled-components` mix.
   - Replace `perfect-scrollbar` with native CSS custom scrollbars (eliminates Windows resize/re-render crashes).
   - Replace `react-notification-alert` with `react-toastify` (already installed in `package.json`) wrapped in a clean `useToast` / `notify` utility.
   - Replace `react-modal` with an accessible, reusable `Modal` / `SlideOverDrawer` UI primitive with focus trap and `Escape` key support.
3. **Reusable Domain Abstractions (Eliminating 2,200+ Lines of Duplication):**
   - Single `UserDirectoryView` / `UserFormModal` parameterized by `role` (`'caregiver'` vs `'client'`), toggling `Staff Type` for caregivers and `Medical` fields for clients.
   - Single `MyContractsPage`, `MyInvoicesPage`, and `ProfilePage` shared across `caregiver` and `client` (and `ProfilePage` across all 3 roles).
   - Single `DataTable` component with built-in search, filter pills, empty states, loading skeletons, and pagination.

---

## 6. Proposed New `ecms/client/src/` Folder Structure

```text
ecms/client/src/
├── index.js                         # App entry: AuthProvider + ToastContainer + BrowserRouter
├── App.js                           # Root AppRoutes + global error boundary
├── config/
│   └── env.js                       # Validated REACT_APP_BackEndHost & app constants
├── styles/
│   ├── tokens.css                   # CSS variables (colors, spacing, radii, shadows)
│   └── globals.css                  # Tailwind base/utilities + print styles for invoices
├── services/
│   ├── httpClient.js                # Axios instance, raw JWT request interceptor, soft-auth response interceptor
│   ├── authService.js               # login, checkSession, fetchCurrentUser
│   ├── userService.js               # addUser, updateUser, getUsersByRole, getAllUsers, getUserByEmail, getAllContracts, getCounts, getUserCounts
│   ├── scheduleService.js           # getAllSchedules, generateSchedule
│   └── invoiceService.js            # getAllInvoices, getInvoicesByEmail, createInvoice, updateInvoice
├── contexts/
│   └── AuthContext.js               # Session state (status, user, login, logout, refreshUser)
├── hooks/
│   ├── useUsers.js                  # Fetch, search, filter, create, update caregivers/clients
│   ├── useContracts.js              # Fetch contract buckets, lookup user, append contract
│   ├── useSchedules.js              # Fetch schedules, compute week bounds, check 7-caregiver readiness, generate
│   ├── useInvoices.js               # Fetch all or by-email invoices, create, edit, filter
│   ├── useDashboardStats.js         # Role-aware dashboard aggregation (with client-side contract count fix)
│   └── useDebounce.js               # Debounced search input helper
├── utils/
│   ├── date.js                      # checkContractValidity, getAge, computeWeekRange, formatDate
│   ├── sanitize.js                  # stripImmutableUserFields, normalizeEmail
│   └── toast.js                     # Unified toast wrapper (success, error, warning, info)
├── components/
│   ├── ui/
│   │   ├── Button.js
│   │   ├── Badge.js                 # Role, user status, contract validity badges
│   │   ├── Card.js
│   │   ├── StatCard.js
│   │   ├── Input.js                 # Input, Select, Textarea with label & inline validation error
│   │   ├── DataTable.js             # Searchable, filterable, paginated table + loading/empty states
│   │   ├── Modal.js
│   │   ├── Drawer.js                # Slide-over detail/edit panel
│   │   └── PageHeader.js            # Title, subtitle, breadcrumb, primary action slot
│   ├── layout/
│   │   ├── PortalLayout.js          # Unified responsive shell (Sidebar + Topbar + Content) driven by role nav config
│   │   ├── Sidebar.js
│   │   ├── Topbar.js                # Page title, user menu, logout confirmation modal
│   │   └── PublicLayout.js          # Header + footer for landing/auth pages
│   └── domain/
│       ├── users/
│       │   ├── UserForm.js          # Shared form for Caregiver & Client (role-conditional Staff Type vs Medical)
│       │   ├── UserDetailDrawer.js  # Profile, NextOfKin, EmergencyContact, Medical, Contracts summary
│       │   └── ContactFields.js     # Reusable NextOfKin & EmergencyContact fieldset
│       ├── contracts/
│       │   ├── ContractStatusBadge.js
│       │   ├── ContractTable.js
│       │   └── AddContractModal.js
│       ├── schedules/
│       │   ├── ScheduleRosterGrid.js # 7-day shift matrix (highlights current user's shifts when applicable)
│       │   ├── ReadinessBanner.js   # "X / 7 active caregivers" pre-check indicator
│       │   └── GenerateScheduleModal.js
│       └── invoices/
│           ├── InvoiceFormModal.js  # Create & Edit invoice modal
│           └── InvoicePrintView.js  # Printable invoice card (react-to-print)
├── routes/
│   ├── navConfig.js                 # Role-based sidebar navigation & route metadata
│   ├── ProtectedRoute.js            # Auth + role guard
│   ├── PublicOnlyRoute.js           # Redirects authenticated users to /<role>/dashboard
│   └── AppRoutes.js                 # Centralized route tree + legacy path redirects
└── pages/
    ├── public/
    │   ├── LandingPage.js
    │   └── NotFoundPage.js
    ├── auth/
    │   ├── LoginPage.js
    │   └── RegisterPage.js
    ├── admin/
    │   ├── AdminDashboardPage.js
    │   ├── CaregiversPage.js
    │   ├── ClientsPage.js
    │   ├── ContractsPage.js
    │   ├── SchedulesPage.js
    │   └── InvoicesPage.js
    ├── caregiver/
    │   ├── CaregiverDashboardPage.js
    │   └── CaregiverSchedulePage.js
    ├── client/
    │   └── ClientDashboardPage.js
    └── shared/
        ├── MyContractsPage.js       # Used by caregiver & client
        ├── MyInvoicesPage.js        # Used by caregiver & client
        └── ProfilePage.js           # Used by admin, caregiver & client
```

---

## 7. Phased Rebuild Execution Plan (Phase 2 Blueprint)

- **Phase 2A — Core Foundation & Service Layer:**
  Create `config/env.js`, `services/httpClient.js`, all 4 domain services (`authService`, `userService`, `scheduleService`, `invoiceService`), `utils/*`, `contexts/AuthContext.js`, and `styles/*`. Verify all API contracts and interceptors.
- **Phase 2B — Routing, Guards, Auth & Unified Shell:**
  Build `routes/*`, `components/ui/*`, `components/layout/*`, `LoginPage`, `RegisterPage`, and `ProfilePage`. Verify role-based login redirects, route protection, and session persistence across reloads.
- **Phase 2C — Admin Portal Modules:**
  Build `AdminDashboardPage`, `CaregiversPage`, `ClientsPage`, `ContractsPage`, `SchedulesPage`, and `InvoicesPage` using shared `hooks/*` and `components/domain/*`.
- **Phase 2D — Caregiver & Client Portals + Public Landing:**
  Build `CaregiverDashboardPage`, `CaregiverSchedulePage`, `ClientDashboardPage`, shared `MyContractsPage` & `MyInvoicesPage`, and modernize `LandingPage` & `NotFoundPage`.
- **Phase 2E — Cleanup & Verification:**
  Remove legacy unused files (`admin_routes.js`, `caregiver_routes.js`, `client_routes.js`, `layouts/*`, `views/*`, `demos/*`, dead `data/api.js` endpoints), verify `npm run build` / `npm run lint` in `ecms/client/`, and manually test every role flow against the running backend (`http://localhost:5001`).

---
*Ready for your confirmation to proceed to Phase 2.*
