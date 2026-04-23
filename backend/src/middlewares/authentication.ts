import { type Response, type NextFunction, type Request } from "express";
import jwt from "jsonwebtoken";
import {
  //type AuthenticatedRequest,
  type UserPayload,
} from "../interfaces/interface.js";
const JWT_SECRET = process.env.PRIVATE_JWT_SECRET as string;

const authorizeMe = (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.token;
    if (!token) {
      return res.status(401).json({ message: "not authorized pls login" });
    }

    // verify jwt
    const decoded = jwt.verify(token, JWT_SECRET) as UserPayload;

    req.user = decoded;
    // send to controller
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      // cant do error: any
      return res.status(401).json({ error: "EXPIRED" }); // must match data.error in index.ts $lib in the frontend
    }
    return res.status(403).json({ error: "INVALID" });
  }
};

export default authorizeMe;

// i extended the Request interface with user so i technically dont need authenticatedRequest anymore
export const isAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      error: "FORBIDDEN",
      message: "admins only route!!!!!!!!!!!",
    });
  }
  next();
};
