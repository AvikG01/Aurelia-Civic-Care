# Backend Workflow (`ecms/server`)

The backend is a Node.js + Express REST API backed by MongoDB via Mongoose (`^5.13.2`), with `bcryptjs` password hashing and `jsonwebtoken` authentication.

---

## 1. Server Startup & Database Connection Workflow

```mermaid
flowchart TD
    Start["node index.js (server/index.js)"] --> MW["Register Middlewares:<br/>express.json(), cookieParser(), cors()"]
    MW --> DBReq["require('./db') (server/db.js)"]
    DBReq --> LoadEnv["dotenv.config() loads server/.env"]
    LoadEnv --> EnvCheck{"process.env.LocalPort === port?"}
    EnvCheck -->|"Yes (Local)"| LocalMongo["Connect to process.env.mongoURL<br/>(mongodb://localhost:27017/ecms)"]
    EnvCheck -->|"No (Production)"| ProdMongo["Connect to process.env.mongoURLProduction"]
    LocalMongo --> Routes["Mount API Routes:<br/>/api/user, /api/invoice, /api/schedule, /api/auth"]
    ProdMongo --> Routes
    Routes --> Listen["app.listen(PORT) -> Port 5001"]
```

- **CORS Allowed Origins (`server/index.js`)**: `http://localhost:3000` and `https://ecms-lovat.vercel.app` with `credentials: true`.
- **Unhandled Rejection Guard**: Logs error and gracefully closes the HTTP server (`process.exit(1)`).

---

## 2. Database Migration & Seeding Workflow (`server/migrate.js`)

`server/migrate.js` exports `migrateDatabase(options)` and `buildSampleData()`, and is runnable via `npm run migrate` (from `ecms/server`).

```mermaid
flowchart LR
    Run["npm run migrate<br/>(or node migrate.js --reset)"] --> Connect["Connect to mongoURL<br/>(mongodb://localhost:27017/ecms)"]
    Connect --> ResetCheck{"--reset flag?"}
    ResetCheck -->|Yes| Clear["deleteMany({}) on Users, Schedule, Invoices"]
    ResetCheck -->|No| Build["buildSampleData()<br/>(Hash passwords with bcryptjs)"]
    Clear --> Build
    Build --> SeedUsers["Upsert-skip Users by email<br/>(1 admin, 8 caregivers, 5 clients)"]
    SeedUsers --> SeedSchedules["Upsert-skip Schedules by start_date + week<br/>(Current week & next week, 7x5 shifts)"]
    SeedSchedules --> SeedInvoices["Upsert-skip Invoices by email + description<br/>(6 sample invoices)"]
    SeedInvoices --> Close["Close Mongoose connection & print summary JSON"]
```

- **Key Constraint Satisfied by Seeding**: `POST /api/schedule/add_schedule` requires **7 active caregivers** (`role: "caregiver", status: "active"`). The migration seeds 7 active caregivers (plus 1 inactive caregiver) so schedule generation works immediately.

---

## 3. Authentication & Middleware Workflow

### Middleware (`server/middleware/auth.js`)
- `auth(req, res, next)`:
  1. Reads JWT from `req.headers.authorization`.
  2. If missing, responds with `{ status: false, msg: "No token, authorization denied" }`.
  3. Verifies token using `process.env.jwtSecret`, attaches decoded payload (`{ id }`) to `req.user`, and calls `next()`.
  4. On verification error, responds with `{ status: false, msg: 'token is not valid' }`.
- `authDetail(req, res, next)`: Verifies token and loads the full `Users` document into `req.user`.

### Auth Routes (`server/routes/api/auth.js`)
- `POST /api/auth`:
  1. Validates `email` and `password`.
  2. Looks up user in `Users` by `email`.
  3. Compares password against stored hash via `bcrypt.compare`.
  4. Signs JWT (`{ id: user.id }`, `expiresIn: 86400`) and returns `{ auth: true, token }`.
- `GET /api/auth/user` *(protected by `auth`)*:
  - Queries `Users.findById(req.user.id).select('-password')` and returns the user document.

---

## 4. API Route Workflows

### User & Contract Routes (`server/routes/api/user.js`)

| Method & Path | Auth | Behavior |
| :--- | :--- | :--- |
| `POST /api/user/add_user` | Public | Validates required fields (`email`, `first_name`, `last_name`, `dob`, `role`, `address`, `phone`, `password`), checks duplicate email, hashes password (`bcrypt.genSalt(10)`), saves `Users` document. |
| `PATCH /api/user/update_user/:id` | `auth` | Hashes `password` if present and updates user via `Users.findByIdAndUpdate(id, req.body)`. |
| `GET /api/user/show_users/:role` | `auth` | Paginates (`current`, 10/page) or returns up to 100 users matching `role` without `password`. |
| `GET /api/user/show_all_users` | `auth` | Returns all users without `password`. |
| `GET /api/user/show_all_contracts` | `auth` | Fetches users and partitions them into `valid`, `expired`, and `noContracts` using `checkDates(start_date, end_date)` against `new Date()`. |
| `GET /api/user/show_user_by_email/:email` | `auth` | Returns a single user (excluding `password`) by email. |
| `GET /api/user/get_counts` | `auth` | Returns `{ users, contracts, clients }` totals for the Admin dashboard. |
| `GET /api/user/get_counts/:email` | `auth` | Returns `{ invoices, contracts }` counts for a specific user email. |
| `GET /api/user/loggedIn` | Public | Checks `req.headers.authorization` JWT validity; returns `true`, `false`, or `{ status: false }`. |

### Schedule Routes (`server/routes/api/schedule.js`)

```mermaid
flowchart TD
    Req["POST /api/schedule/add_schedule<br/>{ first, last, week }"] --> QueryCG["Find up to 7 Users where<br/>role='caregiver' AND status='active'"]
    QueryCG --> Shuffle["Randomly shuffle active caregivers"]
    Shuffle --> CountCheck{"users.length === 7?"}
    CountCheck -->|No| Err400["400: Ensure 7 staffs are active"]
    CountCheck -->|Yes| Loop["For 7 days (0..6):<br/>Assign 5 caregivers rotating across the 7 staffs"]
    Loop --> ExistsCheck{"Existing schedule for week + start_date?"}
    ExistsCheck -->|No| SaveNew["Create & save new Schedule document"]
    ExistsCheck -->|Yes| ReturnOk["Update schedule map & return 200"]
```

- `GET /api/schedule/show_all_schedules` *(protected by `auth`)*: Returns schedules sorted descending by `start_date` and `week`.

### Invoice Routes (`server/routes/api/invoice.js`)

- `POST /api/invoice/add_invoice` *(protected by `auth`)*: Creates and saves a new `Invoices` document.
- `GET /api/invoice/show_invoices` *(protected by `auth`)*: Returns paginated/all invoices.
- `GET /api/invoice/show_invoice/:email` *(protected by `auth`)*: Returns invoices filtered by `email`.
- `PATCH /api/invoice/update_invoice` *(protected by `auth`)*: Updates an invoice by `req.body._id`.

---

## 5. Mongoose Data Models (`server/models/`)

```mermaid
erDiagram
    USERS {
        string email
        string first_name
        string last_name
        string dob
        string role
        string description
        string address
        string phone
        string status
        string staff_type
        object Medical
        string password
        date date_created
        array Contracts
        object NextOfKin
        object EmergencyContact
    }
    SCHEDULE {
        string start_date
        string end_date
        string week
        object schedule
    }
    INVOICES {
        string email
        number amount
        string description
        date date_created
    }
    USERS ||--o{ INVOICES : "referenced by email"
```
