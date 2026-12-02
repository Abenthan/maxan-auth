const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function allowedHosts() {
  const hosts = new Set();
  const origins = (process.env.CORS_ORIGINS || "").split(",").map((origin) => origin.trim()).filter(Boolean);
  for (const origin of origins) {
    try {
      hosts.add(new URL(origin).hostname);
    } catch {
      // origen inválido en configuración
    }
  }
  try {
    hosts.add(new URL(process.env.PUBLIC_URL || "http://localhost:5175").hostname);
  } catch {
    // PUBLIC_URL inválido
  }
  return hosts;
}

function safeRedirect(raw) {
  if (!raw || typeof raw !== "string") return null;
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.username || url.password) return null;
  const isLocalDev = process.env.NODE_ENV !== "production" && LOCAL_HOSTS.has(url.hostname);
  if (isLocalDev) return url.toString();
  if (url.protocol !== "https:") return null;
  if (!allowedHosts().has(url.hostname)) return null;
  return url.toString();
}

function safeApp(raw) {
  if (typeof raw !== "string") return null;
  const app = raw.trim();
  return /^[a-z0-9_-]{1,32}$/i.test(app) ? app : null;
}

module.exports = { safeRedirect, safeApp };
