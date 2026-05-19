import type { Request, Response } from "express";
import { rateLimit } from "express-rate-limit";
import type { RateLimitedRequest } from "../interfaces/middleware.interface.js";

// global rate limiter so the user cant spam and 10 requests per minute is plenty
const createLimiter = (max: number, windowSeconds: number, message: string) => {
  return rateLimit({
    windowMs: windowSeconds * 1000, // 1 minute 60 * 1000ms = 1 minute
    max: max, // limit each IP to x amount of requests per windowMs --> 1 minute
    // message: "too many save requests, please wait a moment. STOP SPAMMING!!!!!!!!!!!!!!",
    standardHeaders: true,
    legacyHeaders: false,
    // ensures retry-after is in seconds and tells how many left
    handler: (req: Request, res: Response) => {
      // so i can above :Request and below the r.rateLimit has a different Interface
      const r = req as RateLimitedRequest;
      // get current time
      const now = Date.now();
      // get the time when the rate limit resets
      const resetTime = r.rateLimit.resetTime.getTime();
      if (resetTime) {
        // calculate how many seconds left
        const secondsLeft = Math.ceil((resetTime - now) / 1000);
        // set header with seconds left
        res.set("Retry-After", String(secondsLeft));
        return res.status(429).send(`${message}: reset in ${secondsLeft}s.`);
      }
      return res.status(429).send(`too many requests: ${message}`);
    },
  });
};

export const publicLimiter = createLimiter(100, 60, "zu viele Aufrufe"); // 100 requests per 1 min
export const apiLimiter = createLimiter(30, 60, "zu viele Speichervorgänge"); // 30 requests per 1 min
export const authLimiter = createLimiter(5, 60 * 15, "zu viele Login-Versuche"); // 5 requests per 15 min
