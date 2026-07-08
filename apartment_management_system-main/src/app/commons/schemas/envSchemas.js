exports.envSchema = {
  type: "object",
  properties: {
    DB_USER: {
      type: "string",
      default: "postgres"
    },
    DB_PASSWORD: {
      type: "string",
      default: "postgres"
    },
    DB_NAME: {
      type: "string",
      default: "postgres"
    },
    DB_HOST: {
      type: "string",
      default: "localhost"
    },
    DB_PORT: {
      type: "string",
      default: "5432"
    },
    DATASTORE_NAMESPACE: {
      type: "string"
    },
    CLOUD_BUCKET_NAME: {
      type: "string"
    },
    JWT_SECRET: { type: "string" },
    JWT_EXPIRES_IN: { type: "string", default: "15m" },
    REFRESH_TOKEN_SECRET: { type: "string" },
    REFRESH_TOKEN_EXPIRES_IN: { type: "string", default: "7d" },
    CORS_ORIGINS: {
      type: "string",
      default: "http://localhost:5173,http://localhost:5174"
    },
    GCS_BUCKET_NAME: {
      type: "string",
      default: ""
    },
    GCS_PROJECT_ID: {
      type: "string",
      default: ""
    },
    GCS_CLIENT_EMAIL: {
      type: "string",
      default: ""
    },
    GCS_PRIVATE_KEY: {
      type: "string",
      default: ""
    },
    GCS_FOLDER: {
      type: "string",
      default: "complaints"
    },
    GEMINI_API_KEY: {
      type: "string",
      default: ""
    },
    NVIDIA_NIM_API_KEY: {
      type: "string",
      default: ""
    }
  }
};
