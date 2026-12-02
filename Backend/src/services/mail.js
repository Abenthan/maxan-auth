const nodemailer = require("nodemailer");
const {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_SECURE,
  SMTP_USER,
  SMTP_PASS,
  MAIL_FROM,
  MAIL_FROM_NAME,
  MAIL_REPLY_TO,
} = require("../config/mail");

let transporter;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE,
      auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
    });
  }
  return transporter;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function fromAddress() {
  const name = MAIL_FROM_NAME.replaceAll('"', "");
  return `"${name}" <${MAIL_FROM}>`;
}

async function sendPasswordResetEmail({ to, nombre, resetUrl }) {
  const safeName = escapeHtml(nombre || "cliente");
  const safeUrl = escapeHtml(resetUrl);

  const text = [
    `Hola ${nombre || "cliente"},`,
    "",
    "Recibimos una solicitud para restablecer la contraseña de tu cuenta de Maxan Sistemas.",
    `Abre este enlace para crear una nueva contraseña (válido por 30 minutos):`,
    resetUrl,
    "",
    "Si no solicitaste este cambio, ignora este mensaje. Tu contraseña actual seguirá funcionando.",
    "",
    "Maxan Sistemas",
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#0c2c59;max-width:560px;margin:0 auto">
      <h1 style="font-size:22px;margin:0 0 16px">Restablece tu contraseña</h1>
      <p>Hola ${safeName},</p>
      <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta de Maxan Sistemas.</p>
      <p>
        <a href="${safeUrl}" style="display:inline-block;background:#0c2c59;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600">
          Crear nueva contraseña
        </a>
      </p>
      <p>El enlace es válido por 30 minutos y solo puede usarse una vez.</p>
      <p style="font-size:14px;color:#475569">Si no solicitaste este cambio, ignora este mensaje. Tu contraseña actual seguirá funcionando.</p>
      <p style="font-size:14px;color:#475569">Maxan Sistemas</p>
    </div>
  `;

  await getTransporter().sendMail({
    from: fromAddress(),
    to,
    replyTo: MAIL_REPLY_TO || undefined,
    subject: "Restablece tu contraseña de Maxan",
    text,
    html,
  });
}

async function verifyMailer() {
  await getTransporter().verify();
}

module.exports = { sendPasswordResetEmail, verifyMailer };
