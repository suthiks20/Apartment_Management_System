const crypto = require("crypto");

function signQrToken(payload, secret, expiresInSeconds) {
  if (!secret) throw new Error("QR token secret is required");

  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = Buffer.from(JSON.stringify({ ...payload, iat: now, exp: now + expiresInSeconds })).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(`${header}.${fullPayload}`).digest("base64url");

  return `${header}.${fullPayload}.${signature}`;
}

function verifyQrToken(token, secret) {
  if (!secret) throw new Error("QR token secret is required");

  const parts = String(token ?? "").split(".");
  if (parts.length !== 3) throw new Error("Invalid token format");

  const [header, payload, signature] = parts;
  const expectedSignature = crypto.createHmac("sha256", secret).update(`${header}.${payload}`).digest("base64url");
  const signatureBuffer = Buffer.from(signature, "base64url");
  const expectedBuffer = Buffer.from(expectedSignature, "base64url");

  if (signatureBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)) {
    throw new Error("Invalid signature");
  }

  const decoded = JSON.parse(Buffer.from(payload, "base64url").toString());
  if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) throw new Error("Token expired");

  return decoded;
}

module.exports = { signQrToken, verifyQrToken };
