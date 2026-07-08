# Apartment Management System (AMS)

> Node.js · Fastify · PostgreSQL · Knex ORM

A modular, multi-tenant REST API backend for residential society management, covering 11 functional modules as defined in the AMS FRD v3.0.

---

## 🗂 Modules

| Module | Path | FRD Reference | Phase |
|---|---|---|---|
| Residents & Units | `src/modules/residents/` + `units/` | M1 | 1 |
| Financial Management | `src/modules/financials/` | M2 | 1+2 |
| Complaints & Maintenance | `src/modules/complaints/` | M3 | 1+2 |
| Visitor & Security | `src/modules/visitors/` | M4 | 1+2 |
| Amenity Booking | `src/modules/amenities/` | M5 | 2 |
| Staff & Vendor Mgmt | `src/modules/staff/` | M6 | 2 |
| Asset & Inventory | `src/modules/assets/` | M7 | 2 |
| Communication (Notices) | `src/modules/notices/` | M8 | 1+3 |
| Meetings & Governance | `src/modules/meetings/` | M9 | 3 |
| Compliance & Documents | `src/modules/compliance/` | M10 | 3 |

---

## 📁 Folder Structure

Each module is **fully decoupled** and follows the same internal layout:

```
src/modules/<module>/
├── commons/
│   └── constants.js        ← DB table name constant
├── routes/
│   └── index.js            ← Fastify route definitions
├── handlers/
│   ├── create.js           ← POST handler
│   ├── getAll.js           ← GET all handler
│   ├── getById.js          ← GET by ID handler
│   ├── update.js           ← PUT handler
│   ├── delete.js           ← DELETE handler
│   └── index.js            ← Handler barrel export
├── services/
│   ├── create.js           ← Business logic for create
│   ├── getAll.js           ← Business logic for list
│   ├── getById.js          ← Business logic + not-found error
│   ├── update.js           ← Business logic for update
│   └── delete.js           ← Business logic for delete
├── repository/
│   ├── <module>.js         ← Knex DB queries (no business logic)
│   └── __mocks__/
│       └── knex.mock.js    ← Jest mock for unit tests
└── schemas/
    ├── create.js           ← AJV schema for POST body
    ├── getAll.js           ← AJV schema for GET list response
    ├── getById.js          ← AJV schema for params + response
    ├── update.js           ← AJV schema for PUT body
    ├── delete.js           ← AJV schema for DELETE params
    └── index.js            ← Schema barrel export
```

---

## 🚀 Getting Started

### 1. Clone the repo
```bash
git clone <your-repo-url>
cd apartment-management-system
```

### 2. Install dependencies
```bash
npm install
```

### 3. Set up environment variables
```bash
cp .env.example .env
# Edit .env with your local DB credentials
```

### 4. Run migrations
```bash
npm run migrate
```

### 5. Start in development
```bash
npm run start:dev
```

Server starts on `http://localhost:4444`  
Swagger UI: `http://localhost:4444/docs`

---

## 🔧 Environment Variables

| Variable | Description | Example |
|---|---|---|
| `DB_HOST` | PostgreSQL host | `10.83.194.157` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_NAME` | Database name | `Apartmentms-db` |
| `DB_USER` | DB username | `team_user` |
| `DB_PASSWORD` | DB password | `123456` |
| `PORT` | API server port | `4444` |
| `LOG_LEVEL` | Logging level | `debug` |

---

## 👥 Team Collaboration Guide

### How to implement a module

Each module has **TODO comments** in the schemas and repository files. Follow these steps:

1. **Read the FRD** — each module maps to a section (M1–M11). Find the field definitions, validation rules, and API behaviour.

2. **Fill in `schemas/create.js`** — add `required` fields and `properties` from the FRD validation table.

3. **Fill in `schemas/update.js`** — add optional updatable fields.

4. **Fill in `repository/<module>.js`** — add any additional query functions beyond basic CRUD (e.g. filter by status, join with other tables).

5. **Fill in `services/`** — add business logic, enforce business rules (BR-XX), call repo functions.

6. **Update migrations** — each migration file has a `TODO` comment pointing to the full FRD table set. Implement the full schema.

### Module assignment suggestion

| Team Member | Module(s) |
|---|---|
| Member 1 | `residents` + `units` (M1 — foundation for all others) |
| Member 2 | `complaints` + `visitors` (M3 + M4) |
| Member 3 | `notices` + `financials` (M8 + M2) |
| Member 4 | `amenities` + `staff` + `assets` (M5 + M6 + M7) |
| Member 5 | `meetings` + `compliance` (M9 + M10) |

---

## 🧪 Running Tests
```bash
npm run test:unit
```

---

## 📜 Available Scripts

| Script | Description |
|---|---|
| `npm run start:dev` | Start with nodemon + pretty logs |
| `npm run start` | Production start |
| `npm run migrate` | Run all pending migrations |
| `npm run migrate:down` | Roll back last migration |
| `npm run migrate:make <name>` | Create a new migration file |
| `npm run test:unit` | Run unit tests |
| `npm run lint` | Run ESLint |
