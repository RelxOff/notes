import type { Request } from "express";

export interface RateLimitedRequest extends Request {
  rateLimit: {
    limit: number;
    current: number;
    remaining: number;
    resetTime: Date;
  };
}
