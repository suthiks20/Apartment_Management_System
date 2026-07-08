require("dns").setDefaultResultOrder("ipv4first");
require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
const fastifyEnv = require("@fastify/env");
const fastifyHealthcheck = require("fastify-healthcheck");
const envSchema = require("env-schema");
const swagger = require("@fastify/swagger");
const swaggerUi = require("@fastify/swagger-ui");
const fastifyMetrics = require("fastify-metrics");
const jwt = require("jsonwebtoken");

const { envSchema: schema } = require("./app/commons/schemas/envSchemas");
const { knexConfig } = require("../config/index");

// PLUGINS
const ajv = require("./app/plugins/ajv");
const memCache = require("./app/plugins/mem-cache");
const knex = require("./app/plugins/knex");
const readGcpSecret = require("./app/plugins/readGcpSecret");
const httpClient = require("./app/plugins/httpClient");
const pubsub = require("./app/plugins/pubsub");
const cloudBucket = require("./app/plugins/cloudBucket");

const {
  extractLogTrace,
  requestLogging,
  responseLogging
} = require("./app/hooks/logging");

const {
  SWAGGER_CONFIGS,
  SWAGGER_UI_CONFIGS,
  SERVER_CONFIGS
} = require("./app/commons/configs");

const { METRICS_CONFIGS } = require("./app/commons/metrics.config");
const { errorHandler, CustomError } = require("./app/errorHandler");

// MODULE ROUTES
const dashboardRoutes = require("./modules/dashboard/routes");
const authRoutes = require("./modules/auth/routes");
const residentsRoutes = require("./modules/residents/routes");
const unitsRoutes = require("./modules/units/routes");
const visitorsRoutes = require("./modules/visitors/routes");
const complaintsRoutes = require("./modules/complaints/routes");
const noticesRoutes = require("./modules/notices/routes");
const financialsRoutes = require("./modules/financials/routes");
const amenitiesRoutes = require("./modules/amenities/routes");
const staffRoutes = require("./modules/staff/routes");
const assetsRoutes = require("./modules/assets/routes");
const meetingsRoutes = require("./modules/meetings/routes");
const complianceRoutes = require("./modules/compliance/routes");
const rolesRoutes      = require("./modules/roles/routes");
const searchRoutes     = require("./modules/search/routes");
const societiesRoutes  = require("./modules/societies/routes");
const copilotRoutes    = require("./modules/copilot/routes");
const mobileRoutes     = require("./modules/mobile/routes");

async function create() {
  // eslint-disable-next-line global-require
  const fastify = require("fastify")(SERVER_CONFIGS);

  fastify.setErrorHandler(errorHandler());

  await fastify.register(fastifyHealthcheck);

  // CORS — explicit allowlist driven by CORS_ORIGINS env var
  const rawOrigins = process.env.CORS_ORIGINS ?? "http://localhost:5173,http://localhost:5174";
  const allowedOrigins = rawOrigins.split(",").map(o => o.trim()).filter(Boolean);

  await fastify.register(require("@fastify/cors"), {
    origin: (origin, cb) => {
      // Allow requests with no Origin header (native mobile, Postman desktop, curl)
      if (!origin) return cb(null, true);
      if (allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error(`CORS: origin '${origin}' not allowed`), false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Society-Id"]
  });

  // Env vars plugin — MUST be first so process.env is populated
  await fastify.register(fastifyEnv, {
    dotenv: true,
    schema
  });

  // HOOKS
  fastify.addHook("onRequest", extractLogTrace);
  fastify.addHook("preValidation", requestLogging);
  fastify.addHook("onSend", responseLogging);

  // PLUGINS
  await fastify.register(ajv);
  await fastify.register(httpClient);
  await fastify.register(knex, knexConfig);
  await fastify.register(memCache);
  await fastify.register(readGcpSecret);

  // Swagger
  await fastify.register(swagger, SWAGGER_CONFIGS);
  await fastify.register(swaggerUi, SWAGGER_UI_CONFIGS);

  await fastify.register(pubsub);
  await fastify.register(cloudBucket);
  await fastify.register(require("@fastify/multipart"), {
    limits: { fileSize: 5 * 1024 * 1024 },
  });

  // JWT AUTHENTICATION HOOK
  const PUBLIC_PATHS = [
    "/v1/auth/login",
    "/v1/auth/refresh",
    "/v1/residents/qr/verify",
    "/health",
    "/metrics"
  ];

  fastify.addHook("onRequest", async (request) => {
    // Allow CORS preflight requests to pass through
    if ((request.raw && request.raw.method === "OPTIONS") || request.method === "OPTIONS") {
      return;
    }

    // routeOptions may be undefined for some requests (e.g. preflight), guard safely
    const routeUrl = request.routeOptions && request.routeOptions.url ? request.routeOptions.url : null;
    if (routeUrl && PUBLIC_PATHS.includes(routeUrl)) {
      return;
    }

    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      if (process.env.NODE_ENV !== "production" || process.env.DISABLE_AUTH === "true") {
        request.user = {
          user_id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
          role: "ADMIN",
          society_id: 1,
          email: "dev@local"
        };
        return;
      }

      throw CustomError.create({
        httpCode: 401,
        message: "Missing or invalid authorization header",
        code: "UNAUTHORIZED"
      });
    }

    const token = authHeader.split(" ")[1];

    try {
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET
      );

      request.user = {
        user_id: decoded.user_id,
        role: decoded.role,
        society_id: decoded.society_id,
        email: decoded.email,
        resident_id: decoded.resident_id || null,
        staff_id: decoded.staff_id || null,
        resident_type: decoded.resident_type || null,
        unit_id: decoded.unit_id || null,
        owner_resident_id: decoded.owner_resident_id || null
      };
    } catch (err) {
      throw CustomError.create({
        httpCode: 401,
        message: "Invalid or expired token",
        code: "UNAUTHORIZED"
      });
    }
  });

  // SOCIETY ISOLATION HOOK
  // For every non-SUPER_ADMIN authenticated request, enforce the society_id from the
  // JWT. This prevents cross-society data leakage when a user supplies an arbitrary
  // society_id in their query string or request body.
  // Runs in preValidation so both request.query and request.body are available.
  fastify.addHook("preValidation", async (request) => {
    if (!request.user || request.user.role === "SUPER_ADMIN") return;

    const societyId = request.user.society_id;
    if (societyId == null) return;

    // Always stamp query so handlers that read ?society_id always get the JWT value,
    // even when the client omitted it.
    if (request.query && typeof request.query === "object") {
      request.query.society_id = societyId;
    }

    // Only override body when the field is already present — avoids injecting an
    // unexpected property into schemas that use additionalProperties: false.
    if (
      request.body &&
      typeof request.body === "object" &&
      !Array.isArray(request.body) &&
      "society_id" in request.body
    ) {
      request.body.society_id = societyId;
    }
  });

  // ROUTES
  await fastify.register(dashboardRoutes, { prefix: "/v1" });
  await fastify.register(authRoutes, { prefix: "/v1" });
  await fastify.register(residentsRoutes, { prefix: "/v1" });
  await fastify.register(unitsRoutes, { prefix: "/v1" });
  await fastify.register(visitorsRoutes, { prefix: "/v1" });
  await fastify.register(complaintsRoutes, { prefix: "/v1" });
  await fastify.register(noticesRoutes, { prefix: "/v1" });
  await fastify.register(financialsRoutes, { prefix: "/v1" });
  await fastify.register(amenitiesRoutes, { prefix: "/v1" });
  await fastify.register(staffRoutes, { prefix: "/v1" });
  await fastify.register(assetsRoutes, { prefix: "/v1" });
  await fastify.register(meetingsRoutes, { prefix: "/v1" });
  await fastify.register(complianceRoutes, { prefix: "/v1" });
  await fastify.register(rolesRoutes,     { prefix: "/v1" });
  await fastify.register(searchRoutes,    { prefix: "/v1" });
  await fastify.register(societiesRoutes, { prefix: "/v1" });
  await fastify.register(copilotRoutes,   { prefix: "/v1" });
  await fastify.register(mobileRoutes,    { prefix: "/v1/mobile" });

  if (process.env.NODE_ENV !== "test") {
    await fastify.register(
      fastifyMetrics,
      METRICS_CONFIGS
    );
  }

  return fastify;
}

async function start() {
  const fastify = await create();

  const defaultSchema = {
    type: "object",
    properties: {
      HOST: {
        type: "string",
        default: "0.0.0.0"
      },
      PORT: {
        type: "integer",
        default: 4444
      }
    }
  };

  const config = envSchema({
    schema: defaultSchema,
    dotenv: true
  });

  fastify.listen(
    {
      port: config.PORT,
      host: config.HOST
    },
    (err, address) => {
      /* istanbul ignore next */
      if (err) {
        fastify.log.error(err);
        process.exit(1);
      }

      // eslint-disable-next-line no-console
      console.log(`AMS server listening on ${address}`);
      // eslint-disable-next-line no-console
      console.log(`CORS: all origins allowed`);
    }
  );
}

/* istanbul ignore next */
if (process.env.NODE_ENV !== "test") {
  start();
}

module.exports = {
  create,
  start
};