import { createClient } from "redis";
import { REDIS_URL } from "./env.js";

export const redisClient = createClient({
  url: REDIS_URL,
  socket: {
    reconnectStrategy: (retries) => (retries >= 2 ? false : 500),
  },
});

redisClient.on("error", (error) => {
  console.warn("Redis client warning:", error.message || error.code || error);
});

export async function connectRedis() {
  if (!redisClient.isOpen) {
    try {
      await redisClient.connect();
      console.log("Connected to Redis");
    } catch (error) {
      console.warn(
        `Redis is not reachable at ${REDIS_URL}. Continuing without Redis (Google Calendar token caching unavailable).`,
        error instanceof Error ? error.message : error,
      );
    }
  }
}
