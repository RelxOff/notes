import { type Request, type Response, type NextFunction } from "express";
import jwt from "jsonwebtoken";
//import * as dotenv from 'dotenv';
//dotenv.config();
import {
  type AuthenticatedRequest,
  type UserPayload,
} from "../interfaces/interface.js";
const JWT_SECRET = process.env.PRIVATE_JWT_SECRET as string;

const authorizeMe = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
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
    return res.status(403).json({ message: "session expired" + error });
  }
};

export default authorizeMe;
