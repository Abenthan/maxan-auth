const isProduction = process.env.NODE_ENV === "production";

const SMTP_HOST = process.env.SMTP_HOST || (isProduction ? "" : "mailpit");
const SMTP_PORT = Number(process.env.SMTP_PORT || (isProduction ? 587 : 1025));
const SMTP_SECURE = process.env.SMTP_SECURE === "true" || SMTP_PORT === 465;
const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASS = process.env.SMTP_PASS || "";
const MAIL_FROM = process.env.MAIL_FROM || (isProduction ? "" : "no-reply@maxansistemas.com");
const MAIL_FROM_NAME = process.env.MAIL_FROM_NAME || "Maxan Sistemas";
const MAIL_REPLY_TO = process.env.MAIL_REPLY_TO || "";
const PUBLIC_URL = process.env.PUBLIC_URL || (isProduction ? "" : "http://localhost:5175");

if (isProduction && (!SMTP_HOST || !MAIL_FROM || !PUBLIC_URL)) {
  throw new Error("SMTP_HOST, MAIL_FROM y PUBLIC_URL son obligatorios en producción");
}

module.exports = {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_SECURE,
  SMTP_USER,
  SMTP_PASS,
  MAIL_FROM,
  MAIL_FROM_NAME,
  MAIL_REPLY_TO,
  PUBLIC_URL,
};
