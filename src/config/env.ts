import "dotenv/config";

export const PORT = 3001;
export const DATABASE_URL = process.env.DATABASE_URL || "";
export const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";
export const SLOT_GENERATION_DAYS =
  Number(process.env.SLOT_GENERATION_DAYS) || 30;
export const TEMPORAL_ENABLED = "true";

export const TEMPORAL_ADDRESS =
  process.env.TEMPORAL_ADDRESS || "localhost:7233";
export const TEMPORAL_NAMESPACE = process.env.TEMPORAL_NAMESPACE || "default";
export const TEMPORAL_TASK_QUEUE =
  process.env.TEMPORAL_TASK_QUEUE || "calendly-tasks";
export const SMTP_HOST = process.env.SMTP_HOST || "localhost";
export const SMTP_PORT = Number(process.env.SMTP_PORT) || 1025;
export const SMTP_USER = process.env.SMTP_USER || "";
export const SMTP_PASS = process.env.SMTP_PASS || "";
export const EMAIL_FROM =
  process.env.EMAIL_FROM || "Calendly <noreply@example.com>";

export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "";
export const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || "";
export const GOOGLE_REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || "";
export const GOOGLE_SENDER_EMAIL =
  process.env.GOOGLE_SENDER_EMAIL || "info@example.com";
export const GOOGLE_CALENDAR_ID = process.env.GOOGLE_CALENDAR_ID || "primary";
const jwtSecret = process.env.JWT_SECRET?.trim();
if (!jwtSecret) {
  throw new Error("JWT_SECRET environment variable is required");
}
export const JWT_SECRET = jwtSecret;
