# Elderly Care Management System (ECMS) — System Workflows

This folder documents the end-to-end architecture and operational workflows for both the **Frontend** (`ecms/client`) and **Backend** (`ecms/server`) of the Elderly Care Management System.

## Documents in This Folder

- [frontend-workflow.md](./frontend-workflow.md) — React application startup, environment resolution, authentication context, role-based routing (`admin`, `caregiver`, `client`), and feature module flows.
- [backend-workflow.md](./backend-workflow.md) — Express server initialization, MongoDB connection & migration workflow, JWT authentication middleware, API route workflows, and Mongoose data models.

---

## High-Level System Architecture

```mermaid
flowchart LR
    User["Browser User<br/>(Admin / Caregiver / Client)"] -->|HTTP :3000| FE["React Frontend<br/>(ecms/client)"]
    FE -->|Axios + JWT Header| API["Express API Server<br/>(ecms/server :5001)"]
    API -->|JWT Verify| AuthMW["Auth Middleware<br/>(middleware/auth.js)"]
    API -->|Mongoose ODM| DB[("MongoDB<br/>mongodb://localhost:27017/ecms")]
    Migrate["Migration Script<br/>(server/migrate.js)"] -->|Seed Sample Data| DB
```

---

## End-to-End Request & Startup Workflow

```mermaid
sequenceDiagram
    autonumber
    participant Dev as Developer / Host
    participant DB as MongoDB (:27017)
    participant Mig as server/migrate.js
    participant BE as Backend (:5001)
    participant FE as Frontend (:3000)
    participant Browser as User Browser

    Dev->>DB: Ensure MongoDB service is running
    Dev->>Mig: npm run migrate (in ecms/server)
    Mig->>DB: Seed Users (14), Schedules (2), Invoices (6)
    Dev->>BE: node index.js (in ecms/server)
    BE->>DB: Connect via server/.env (mongoURL)
    Dev->>FE: npm start (in ecms/client)
    FE-->>FE: Load client/.env.local -> REACT_APP_BackEndHost=http://localhost:5001
    Browser->>FE: Open http://localhost:3000
    FE->>BE: GET /api/user/loggedIn (Authorization: localStorage token)
    BE-->>FE: false (not logged in) or true (valid JWT)
    Browser->>FE: Submit credentials on /login
    FE->>BE: POST /api/auth { email, password }
    BE-->>FE: { auth: true, token }
    FE->>BE: GET /api/auth/user (Authorization: token)
    BE-->>FE: User profile & role (admin | caregiver | client)
    FE-->>Browser: Render role-specific Dashboard & Sidebar
```

---

## Environment & Port Alignment

| Layer | Config File | Key Variables | Purpose |
| :--- | :--- | :--- | :--- |
| **Backend** | `ecms/server/.env` | `LocalPort=5001`, `mongoURL`, `FrontEndHost=http://localhost:3000`, `BackEndHost=http://localhost:5001`, `jwtSecret` | Configures server port, CORS origin, MongoDB URI, and JWT signing key. |
| **Frontend** | `ecms/client/.env.local` | `REACT_APP_BackEndHost=http://localhost:5001`, `REACT_APP_BackEndHostLocal=http://localhost:5001`, `REACT_APP_EncryptionKey` | Overrides production Render URL in `ecms/client/.env` for local development. |

---

## Quick Run Sequence

1. **Migrate sample data (from `ecms/server`):**
   ```bash
   npm run migrate
   ```
   *(Pass `node migrate.js --reset` to wipe collections and re-seed from scratch.)*
2. **Start backend (from `ecms/server`):**
   ```bash
   node index.js
   ```
3. **Start frontend (from `ecms/client`, Node 16):**
   ```bash
   npm start
   ```
4. **Access the app:** http://localhost:3000 (API at http://localhost:5001).
