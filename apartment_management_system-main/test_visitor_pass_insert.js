const http = require("http");

const payload = {
  unit_id: "unit-123",
  resident_id: "resident-456",
  visitor_name: "Test Visitor",
  visitor_mobile: "9876543210",
  valid_from: "2026-06-18",
  valid_until: "2026-12-31",
  allowed_days: ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"],
  allowed_time_from: "08:00",
  allowed_time_to: "20:00",
  pass_purpose: "Regular Visit"
};

const options = {
  hostname: "localhost",
  port: 3000,
  path: "/v1/visitor-passes",
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": "Bearer test-token"
  }
};

const req = http.request(options, (res) => {
  let data = "";
  
  res.on("data", (chunk) => {
    data += chunk;
  });

  res.on("end", () => {
    console.log("\n=== RESPONSE ===");
    console.log("Status:", res.statusCode);
    console.log("Headers:", res.headers);
    console.log("Body:", data);
    try {
      console.log("Parsed:", JSON.stringify(JSON.parse(data), null, 2));
    } catch (e) {
      console.log("(Could not parse JSON response)");
    }
  });
});

req.on("error", (e) => {
  console.error("Request error:", e);
});

console.log("Sending POST request to /v1/visitor-passes");
console.log("Payload:", JSON.stringify(payload, null, 2));
console.log("\n=== WAITING FOR RESPONSE ===\n");

req.write(JSON.stringify(payload));
req.end();
