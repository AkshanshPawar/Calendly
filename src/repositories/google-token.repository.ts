import { redisClient } from "../config/redis.js";

const GOOGLE_REFRESH_TOKEN_KEY = "google:project-calendar:refresh-token";

export async function saveProjectGoogleRefreshToken(refreshToken: string) {
  if (!redisClient.isOpen) {
    throw new Error("Redis is not connected; cannot store Google refresh token");
  }
  await redisClient.set(GOOGLE_REFRESH_TOKEN_KEY, refreshToken);
}

export async function getProjectGoogleRefreshToken() {
  if (!redisClient.isOpen) {
    return null;
  }
  return redisClient.get(GOOGLE_REFRESH_TOKEN_KEY);
}
