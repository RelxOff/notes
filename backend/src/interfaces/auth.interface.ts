import type { Request } from "express";
import type { JWTPayload } from "jose";

export interface IJWTData {
  // still in use? -----------------------------------------------------------------
  jwtToken: string;
  email: string;
}
// is an extarnal interface and my extended data is not garantueed so i need to validate them before using them so they are not undefined
export interface SupabaseJwtPayload extends JWTPayload {
  sub?: string;
  email?: string;
  app_metadata?: {
    role?: string;
  };
  user_metadata?: {
    username?: string;
  };
}
export interface UserPayload {
  userId: string;
  email: string;
  role: string;
  username?: string;
}
export interface AuthenticatedRequest extends Request {
  user: UserPayload;
}

export interface DecodedJWTRequest extends Request {
  //! is this needed because of the global thing
  user: {
    userId: string;
    email: string;
    role: string;
    iat: number; // issued at
    exp: number;
  };
}
