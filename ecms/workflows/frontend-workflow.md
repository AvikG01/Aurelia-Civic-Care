# Frontend Workflow (`ecms/client`)

The frontend is a React 17 single-page application built with Create React App (`react-scripts`), React Router v5, Axios, Reactstrap/Bootstrap, and TailwindCSS/Twin.macro.

---

## 1. Startup & Environment Resolution

1. `ecms/client` loads environment variables according to Create React App precedence (`.env.local` overrides `.env`).
2. `src/data/api.js` reads `process.env.REACT_APP_BackEndHost` (set to `http://localhost:5001` in `client/.env.local`) and builds all endpoint URLs under:
   - `caregiver`
   - `schedule`
   - `invoice_api`
   - `user`
   - `authenticate`
3. `src/index.js` mounts `<AuthContext>` (`AuthContextProvider`) around `<App />`, which renders `<RouterComp />` (`src/Router.js`).

---

## 2. Authentication & Session Restoration Flow

```mermaid
flowchart TD
    Start["App Mount (index.js)"] --> AuthInit["AuthContextProvider useEffect()"]
    AuthInit --> SetHeader["Set Axios Authorization header = localStorage.getItem('token')"]
    SetHeader --> CheckLoggedIn["GET /api/user/loggedIn"]
    CheckLoggedIn -->|status === false| ClearToken["Remove token, setLoggedIn(false)"]
    ClearToken --> PublicRoutes["RouterComp renders / or /login"]
    CheckLoggedIn -->|true| FetchUser["GET /api/auth/user"]
    FetchUser --> SetState["setLoggedIn(true) & setUserDetail(user.data)"]
    SetState --> RoleCheck{"userDetail.role"}
    RoleCheck -->|admin| AdminDash["AdminLayout (/admin/dashboard)"]
    RoleCheck -->|caregiver| CgDash["CaregiverLayout (/caregiver/dashboard)"]
    RoleCheck -->|client| ClientDash["ClientLayout (/client/dashboard)"]
```

### Login Sequence (`src/views/auth/Login.js`)

1. User enters `email` and `password` on `/login`.
2. `loginFunc(e)` normalizes the email (`email.toLowerCase().replace(/ /g, "")`) and sends `POST /api/auth` (`authenticate.userAuth`).
3. On `{ auth: true, token }`:
   - Saves `token` to `window.localStorage`.
   - Calls `getLoggedIn()` from `useAuth()` to set Axios default `Authorization` header and fetch `userDetail` via `GET /api/auth/user`.
   - Navigates via `history.push("/admin/dashboard")`; `RouterComp` then enforces the user's actual `userDetail.role` route (`/admin`, `/caregiver`, or `/client`).
4. On failure, displays `err.response.data.msg` on the login form.

---

## 3. Role-Based Routing & Layout Workflow

`src/Router.js` uses `Switch` + `renderRoleRoute(role, Layout, defaultPath)` to isolate views by role:

| Role | Layout Component | Route Config | Available Pages |
| :--- | :--- | :--- | :--- |
| **Public** | — | `src/Router.js` | `/` (`Homepage`), `/login` (`LoginPage`) |
| **Admin** | `src/layouts/Admin.js` | `src/admin_routes.js` | `/admin/dashboard`, `/admin/invoice`, `/admin/caregiver`, `/admin/clients`, `/admin/contract`, `/admin/schedule`, `/admin/user-page` |
| **Caregiver** | `src/layouts/Caregiver.js` | `src/caregiver_routes.js` | `/caregiver/dashboard`, `/caregiver/invoices`, `/caregiver/contracts`, `/caregiver/user-page` |
| **Client** | `src/layouts/Client.js` | `src/client_routes.js` | `/client/dashboard`, `/client/invoices`, `/client/contracts`, `/client/user-page` |

Each Layout (`Admin`, `Caregiver`, `Client`) wraps the active view with:
- `Sidebar` (navigation links generated from the role's route array)
- `DemoNavbar` (page header & user/logout controls)
- `Footer`

---

## 4. Feature Module Workflows

### Admin Modules (`src/views/admin/`)

```mermaid
flowchart TB
    AdminDash["Admin Dashboard (Dashboard.js)"] -->|GET /api/user/get_counts| Stats["Display Total Contracts & Clients"]
    AdminDash --> EmbedContracts["Embedded Contracts (Contract.js)"]
    AdminDash --> EmbedSchedules["Embedded Weekly Schedule (caregiver/Schedule.js)"]

    CGView["CareGiver.js"] -->|GET /api/user/show_users/caregiver| ListCG["List / Search Caregivers"]
    CGView -->|POST /api/user/add_user role=caregiver| AddCG["Add Caregiver + NextOfKin"]
    CGView -->|PATCH /api/user/update_user/:id| EditCG["Edit Caregiver"]

    ClientView["Client.js"] -->|GET /api/user/show_users/client| ListClient["List / Search Clients"]
    ClientView -->|POST /api/user/add_user role=client| AddClient["Add Client + Medical + NextOfKin"]
    ClientView -->|PATCH /api/user/update_user/:id| EditClient["Edit Client"]

    ContractView["Contract.js"] -->|GET /api/user/show_all_contracts| FilterCts["Filter: All / Valid / Expired / No Contract"]
    ContractView -->|GET /api/user/show_user_by_email/:email + PATCH| AddCt["Attach Contract to User"]

    SchView["Schedule.js"] -->|GET /api/schedule/show_all_schedules| ListSch["List Weekly Schedules"]
    SchView -->|POST /api/schedule/add_schedule| GenSch["Generate 7-Day Shift Roster"]

    InvView["Invoice.js"] -->|GET /api/invoice/show_invoices| ListInv["List & Preview Invoices"]
    InvView -->|GET /api/user/show_user_by_email/:email + POST /api/invoice/add_invoice| AddInv["Create Invoice for User"]
```

### Caregiver Modules (`src/views/caregiver/`)

- **Dashboard (`Dashboard.js`)**: Calls `GET /api/user/get_counts/:email` for contract/invoice totals and embeds `caregiver/Schedule.js` to display the shift roster whose `start_date`–`end_date` covers today's date.
- **Invoices (`Invoice.js`)**: Calls `GET /api/invoice/show_invoice/:email` for the logged-in caregiver's invoices.
- **Contracts (`Contract.js`)**: Calls `GET /api/user/show_user_by_email/:email` and evaluates each contract's `start_date`/`end_date` against the current date (`Valid` vs `Expired`).
- **User Profile (`User.js`)**: Displays and updates profile details via `PATCH /api/user/update_user/:id`.

### Client Modules (`src/views/client/`)

- **Dashboard (`Dashboard.js`)**: Calls `GET /api/user/get_counts/:email` to show total contracts and invoices.
- **Invoices (`Invoice.js`)**: Lists and opens printable/viewable invoices fetched via `GET /api/invoice/show_invoice/:email`.
- **Contracts (`Contract.js`)**: Displays client contracts and validity status from `GET /api/user/show_user_by_email/:email`.
- **User Profile (`User.js`)**: Displays client personal, medical (`blood_group`, `genotype`, `allergy`, `others`), and contact details from `userDetail`.
