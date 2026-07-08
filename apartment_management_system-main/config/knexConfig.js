require("dns").setDefaultResultOrder("ipv4first");
const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
});

const useSSL = process.env.DB_SSL === "true";

console.log("DB_HOST:", process.env.DB_HOST);
console.log("DB_NAME:", process.env.DB_NAME);
console.log("DB_SSL:", process.env.DB_SSL);

if (useSSL) {
  if (!process.env.PGSSLMODE) process.env.PGSSLMODE = "require";
} else {
  // Explicitly disable SSL so stale env vars cannot force a TLS handshake
  process.env.PGSSLMODE = "disable";
}

const knexConfig = {
  client: "pg",

  connection: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: useSSL ? { rejectUnauthorized: false } : false,
    connectionTimeoutMillis: Number(process.env.DB_CONNECTION_TIMEOUT || 10000),
    statement_timeout: Number(process.env.DB_STATEMENT_TIMEOUT || 30000),
  },

  acquireConnectionTimeout: 10000,

  migrations: {
    tableName: "knex_migrations",
    directory: path.resolve(__dirname, "../migrations"),
  },

  asyncStackTraces: false,
  debug: false,
};

module.exports = knexConfig;