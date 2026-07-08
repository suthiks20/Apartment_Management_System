const http = require("http");

const options = {
  hostname: "localhost",
  port: 4444,
  path: "/v1/sos-alerts?society_id=1",
  method: "GET",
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
    console.log("\n=== SOS ALERTS API RESPONSE ===");
    console.log("Status:", res.statusCode);
    console.log("Headers:", res.headers);
    console.log("\nRaw Body:");
    console.log(data);
    console.log("\nParsed Body:");
    try {
      const parsed = JSON.parse(data);
      console.log(JSON.stringify(parsed, null, 2));
      
      console.log("\n=== RESPONSE STRUCTURE ===");
      console.log("success:", parsed.success);
      console.log("message:", parsed.message);
      console.log("data:", typeof parsed.data);
      console.log("data.data:", Array.isArray(parsed.data?.data) ? `Array(${parsed.data.data.length})` : typeof parsed.data?.data);
      console.log("data.meta:", typeof parsed.data?.meta);
      
      if (Array.isArray(parsed.data?.data) && parsed.data.data.length > 0) {
        console.log("\n=== FIRST RECORD ===");
        console.log(JSON.stringify(parsed.data.data[0], null, 2));
      }
    } catch (e) {
      console.log("Could not parse JSON:", e.message);
    }
  });
});

req.on("error", (e) => {
  console.error("Request error:", e);
});

console.log("Calling GET /v1/sos-alerts");
req.end();
