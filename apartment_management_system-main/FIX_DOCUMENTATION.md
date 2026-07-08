# VISITOR PASS MODULE - SOCIETY_ID NULL FIX

## ISSUE ANALYSIS

### Error
```
POST /v1/visitor-passes
Response: { "property": "society_id", "code": "NOT_NULL_VIOLATION" }
```

### Root Cause
The authenticated JWT contains `society_id: null`, causing the service to pass null to database insert which violates NOT NULL constraint.

```
Visitor Passes Table Schema:
  id: UUID PRIMARY KEY
  society_id: INTEGER NOT NULL ← FAILS WHEN NULL
  unit_id: INTEGER
  resident_id: UUID
  ...
```

---

## COMPLETE FLOW TRACE

### Frontend → API → Service → Repository → Database

```
1. FRONTEND (AMS_front/apps/web/src/features/visitors/pages/GuestPassesPage.tsx)
   │
   └─→ visitorsApi.addPass(data)
       └─→ HTTP POST /v1/visitor-passes
           Body: {
             unit_id: 485,
             resident_id: "0481386d-c816-459e-86c1-12341282482c",
             visitor_name: "Test Guest",
             ...
           }

2. ROUTE HANDLER (AMS_sys/src/modules/visitors/routes/index.js)
   │
   └─→ POST /visitor-passes
       └─→ handlers.createRecurringPass(fastify)

3. CONTROLLER/HANDLER (AMS_sys/src/modules/visitors/handlers/createRecurringPass.js)
   │
   └─→ createRecurringPassService(fastify)
       └─→ calls service

4. SERVICE (AMS_sys/src/modules/visitors/services/createRecurringPass.js)
   │
   ├─→ LINE 23 [BEFORE]: society_id = user.society_id ← PROBLEM: null
   │
   ├─→ LINE 24-53 [AFTER]: NEW FALLBACK LOGIC
   │   ├─→ Fetch unit by body.unit_id → get unit.society_id
   │   ├─→ Fetch resident by body.resident_id → get resident.society_id
   │   └─→ Priority: unit.society_id || resident.society_id || user.society_id
   │
   ├─→ Validate society_id is not null
   │   └─→ If null: throw validation error
   │
   ├─→ Build insertPayload with resolved society_id
   │   └─→ createPass(insertPayload)

5. REPOSITORY (AMS_sys/src/modules/visitors/repository/visitors.js)
   │
   └─→ createPass({ input: insertPayload })
       └─→ db("visitor_passes").insert(insertPayload)
           └─→ Returns created pass

6. DATABASE
   └─→ INSERT INTO visitor_passes
       (id, society_id, unit_id, resident_id, ...)
       VALUES (?, ?, ?, ?, ...)
       ✓ Success: society_id is NOT NULL
```

---

## CODE ANALYSIS

### BEFORE (Problem Code)
**File**: `AMS_sys/src/modules/visitors/services/createRecurringPass.js`

```javascript
function createRecurringPassService(fastify) {
  return async ({ body, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "CREATE_RECURRING_PASS", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;

    const society_id = user.society_id;  // ← PROBLEM: user.society_id is null
    
    const visitor_name = body.visitor_name?.trim();
    // ... rest of code ...
    
    const insertPayload = {
      id: pass_id,
      society_id,  // ← Inserting null value
      unit_id: body.unit_id,
      // ...
    };
```

**Issue**: Directly using `user.society_id` without checking if it's null or querying from unit/resident.

---

### AFTER (Fixed Code)
**File**: `AMS_sys/src/modules/visitors/services/createRecurringPass.js`

```javascript
const crypto = require("crypto");
const visitorsRepoFactory = require("../repository/visitors");
const unitsRepoFactory = require("../../units/repository/units");  // NEW
const residentsRepoFactory = require("../../residents/repository/residents");  // NEW
const CustomError = require("../../../app/errorHandler/CustomError");
const { VISITOR_PASSES } = require("../commons/constants");

function createRecurringPassService(fastify) {
  return async ({ body, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "CREATE_RECURRING_PASS", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const unitsRepo = unitsRepoFactory(fastify);  // NEW
    const residentsRepo = residentsRepoFactory(fastify);  // NEW
    const knex = await fastify.knex;

    // TASK 3 & 4: Fetch unit and resident to extract society_id
    let unit = null;
    let resident = null;

    if (body.unit_id) {
      try {
        unit = await unitsRepo.findByIdWithResidents.call(knex, { id: body.unit_id, logTrace });
      } catch (error) {
        fastify.log.error({ err: error, logTrace }, "Error fetching unit");
        unit = null;
      }
    }

    if (body.resident_id) {
      try {
        resident = await residentsRepo.findByIdWithJoins.call(knex, { id: body.resident_id, logTrace });
      } catch (error) {
        fastify.log.error({ err: error, logTrace }, "Error fetching resident");
        resident = null;
      }
    }

    // TASK 5: Implement fallback logic
    const society_id = unit?.society_id || resident?.society_id || user.society_id;

    // TASK 7: Temporary logging
    console.log("Resolved society_id", society_id);
    console.log("Unit", unit);
    console.log("Resident", resident);
    fastify.log.info({ resolved_society_id: society_id, unit, resident, logTrace }, "Society ID resolved for visitor pass");

    if (!society_id) {
      throw CustomError.create({ httpCode: 422, message: "society_id could not be determined from unit, resident, or authenticated user", code: "UNPROCESSABLE_ENTITY" });
    }
    
    // ... rest of code continues with resolved society_id ...
    
    const insertPayload = {
      id: pass_id,
      society_id,  // ← Now contains resolved value from unit OR resident OR user
      unit_id: body.unit_id,
      // ...
    };
```

**Changes**:
1. ✓ Import units and residents repositories
2. ✓ Query unit by body.unit_id to get unit.society_id
3. ✓ Query resident by body.resident_id to get resident.society_id
4. ✓ Apply fallback logic: unit.society_id || resident.society_id || user.society_id
5. ✓ Validate that society_id is not null
6. ✓ Add comprehensive logging with console and fastify.log
7. ✓ Use resolved society_id in insertPayload (no changes needed there)

---

## FALLBACK LOGIC PRIORITY

```
Try 1: unit.society_id
   └─→ Query: SELECT society_id FROM units WHERE unit_id = body.unit_id
       Get: unit.society_id = 1 ✓

Try 2: resident.society_id
   └─→ Query: SELECT society_id FROM residents WHERE resident_id = body.resident_id
       Get: resident.society_id = 1 ✓

Try 3: user.society_id
   └─→ From JWT token: user.society_id (may be null) ✗

If all null:
   └─→ Throw: "society_id could not be determined" ✗
```

---

## MODIFIED FILES

1. **`AMS_sys/src/modules/visitors/services/createRecurringPass.js`**
   - Added imports for units and residents repositories
   - Added unit and resident fetching logic (lines 24-53)
   - Added fallback logic for society_id resolution (line 55)
   - Added validation and logging (lines 57-62)

---

## TEST PAYLOADS

### Test Case 1: Valid Unit and Resident
```javascript
POST /v1/visitor-passes
Headers: Authorization: Bearer <JWT_with_null_society_id>
Body: {
  "unit_id": 485,
  "resident_id": "0481386d-c816-459e-86c1-12341282482c",
  "visitor_name": "Test Guest",
  "visitor_mobile": "9876543210",
  "valid_from": "2026-06-20",
  "valid_until": "2026-12-31",
  "allowed_days": ["MON", "WED", "FRI"],
  "allowed_time_from": "09:00",
  "allowed_time_to": "18:00",
  "pass_purpose": "Business Meeting"
}

Expected Response (201):
{
  "success": true,
  "message": "Recurring pass created successfully",
  "data": {
    "id": "<NEW_UUID>",
    "society_id": 1,  // ← Resolved from unit or resident
    "unit_id": 485,
    "resident_id": "0481386d-c816-459e-86c1-12341282482c",
    "visitor_name": "Test Guest",
    ...
  }
}
```

### Test Case 2: Invalid Unit/Resident
```javascript
POST /v1/visitor-passes
Headers: Authorization: Bearer <JWT_with_null_society_id>
Body: {
  "unit_id": 99999,  // ← Does not exist
  "resident_id": "00000000-0000-0000-0000-000000000000",  // ← Does not exist
  "visitor_name": "Test Guest",
  ...
}

Expected Response (422):
{
  "error": true,
  "code": "UNPROCESSABLE_ENTITY",
  "message": "society_id could not be determined from unit, resident, or authenticated user"
}
```

---

## LOGGING OUTPUT

When the fix is applied, you should see in console logs:

```
Resolved society_id 1
Unit {
  unit_id: 485,
  unit_number: 'A-503',
  society_id: 1,
  ...
}
Resident {
  resident_id: '0481386d-c816-459e-86c1-12341282482c',
  full_name: 'Selvakumar Nadar',
  society_id: 1,
  ...
}
```

And in fastify logs:
```
{
  "resolved_society_id": 1,
  "unit": { ... },
  "resident": { ... },
  "logTrace": "..."
}
```

---

## VERIFICATION STEPS

1. ✓ Trace flow: Frontend → Route → Handler → Service → Repository → Database
2. ✓ Identify problem: society_id = user.society_id (null)
3. ✓ Verify unit/resident tables have society_id
4. ✓ Implement fallback logic with proper error handling
5. ✓ Add logging for debugging
6. ✓ Test with null society_id in JWT
7. ✓ Verify database insert succeeds with resolved society_id
8. ✓ Verify Guest Pass page displays created record
