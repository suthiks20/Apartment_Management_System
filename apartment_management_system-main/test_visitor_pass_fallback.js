const http = require("http");

const payload = {
  unit_id: 485,
  resident_id: "0481386d-c816-459e-86c1-12341282482c",
  visitor_name: "Test Guest",
  visitor_mobile: "9876543210",
  valid_from: "2026-06-20",
  valid_until: "2026-12-31",
  allowed_days: ["MON", "WED", "FRI"],
  allowed_time_from: "09:00",
  allowed_time_to: "18:00",
  pass_purpose: "Business Meeting"
};

const options = {
  hostname: "localhost",
  port: 3000,
  path: "/v1/visitor-passes",
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiNDQ0NDQ0NDQtNDQ0NC00NDQ0LTQ0NDQtNDQ0NDQ0NDQ0NDQ0Iiwicm9sZSI6IkFETUlOIiwic29jaWV0eV9pZCI6bnVsbH0.abc123"
  }
};

console.log("\n=== TEST: CREATE VISITOR PASS WITH NULL SOCIETY_ID IN JWT ===\n");
console.log("Payload:", JSON.stringify(payload, null, 2));
console.log("\nSending POST /v1/visitor-passes with fallback logic...\n");

const req = http.request(options, (res) => {
  let data = "";

  res.on("data", (chunk) => {
    data += chunk;
  });

  res.on("end", () => {
    console.log("Status Code:", res.statusCode);
    console.log("\nResponse:");
    console.log(JSON.stringify(JSON.parse(data), null, 2));

    if (res.statusCode === 201) {
      console.log("\n✓ SUCCESS! Visitor pass created with resolved society_id");
    } else {
      console.log("\n✗ FAILED! Check the error above");
    }
  });
});

req.on("error", (error) => {
  console.error("Request error:", error.message);
});

req.write(JSON.stringify(payload));
req.end();
