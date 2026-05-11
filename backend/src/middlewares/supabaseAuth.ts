import type { Request, Response, NextFunction } from "express";
import { createRemoteJWKSet, jwtVerify, errors, type JWTPayload } from "jose";

// is an extarnal interface and my extended data is not garantueed so i need to validate them before using them so they are not undefined
interface UserPayload extends JWTPayload {
  //! move this into the interface file
  sub?: string;
  email?: string;
  app_metadata?: {
    role?: string;
  };
  user_metadata?: {
    username?: string;
  };
}

export const verifyJwt = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const token = req.cookies.access_token;
    console.log("jwt verify test");
    console.log(token);
    if (!token) {
      return res
        .status(401)
        .json({ status: "UNAUTHENTICATED", message: "no session found" });
    }

    // asymetric signing private key is never shown only supabase knows it i dont get to see it neither
    // and to verify the jwt there is a jwk set which is public so you can verify the legitimacy
    const PROJECT_JWKS = createRemoteJWKSet(
      new URL(
        "https://dteryobuwyrvkzfsbtvr.supabase.co/auth/v1/.well-known/jwks.json",
      ),
    );
    const { payload } = await jwtVerify(token, PROJECT_JWKS);

    const userPayload = payload as UserPayload;

    if (!userPayload.sub || !userPayload.app_metadata?.role) {
      return res
        .status(400)
        .json({ status: "IDENTITY_ERROR", message: "broken metadata" });
    }

    const userId = userPayload.sub;
    const email = userPayload.email;
    const role = userPayload.app_metadata?.role;
    const username = userPayload.user_metadata?.username;

    if (!userId || !email || !role || !username) {
      return res
        .status(400)
        .json({ status: "IDENTITY_ERROR", message: "incomplete metadata" });
    }

    req.user = {
      userId: userId,
      email: email,
      role: role,
      username: username,
    };

    next();
  } catch (error) {
    console.log(`verify JWT route error: ${error}`);
    if (error instanceof errors.JWTExpired) {
      return res
        .status(401)
        .json({ status: "EXPIRED", message: "session expired" });
    }

    if (
      error instanceof errors.JWTInvalid ||
      error instanceof errors.JWSInvalid
    ) {
      return res
        .status(401)
        .json({ status: "INVALID", message: "token is invalid" });
    }
    return res.status(500).json({
      status: "SERVER_ERROR",
      message: "authentication service unavailable",
    });
  }
};
