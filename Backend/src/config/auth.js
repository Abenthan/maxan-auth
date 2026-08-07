const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "8h";

module.exports = {
  JWT_SECRET: process.env.JWT_SECRET || "maxan-erp-secret-dev",
  JWT_EXPIRES_IN,
  COOKIE_NAME: process.env.COOKIE_NAME || "maxan_session",
  COOKIE_DOMAIN: process.env.COOKIE_DOMAIN || "",
  COOKIE_SECURE: process.env.NODE_ENV === "production",
};
