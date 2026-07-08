const crypto = require("crypto");

function generateQrPayload({ pointId, societyId, blockName, floorNumber, secret }) {
  const data = JSON.stringify({ pointId, societyId, blockName, floorNumber, v: 1 });
  const encoded = Buffer.from(data).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyQrPayload({ payload, secret, expectedPointId, expectedSocietyId }) {
  const parts = payload.split(".");
  if (parts.length !== 2) throw new Error("Invalid QR format");
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig, "base64url");
  const expBuf = Buffer.from(expectedSig, "base64url");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new Error("QR signature invalid");
  }
  const decoded = JSON.parse(Buffer.from(encoded, "base64url").toString());
  if (decoded.pointId !== expectedPointId || decoded.societyId !== expectedSocietyId) {
    throw new Error("QR payload mismatch");
  }
  return decoded;
}

function haversineMetres(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = d => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function generatePointSecret() {
  return crypto.randomBytes(32).toString("hex");
}

module.exports = { generateQrPayload, verifyQrPayload, haversineMetres, generatePointSecret };
