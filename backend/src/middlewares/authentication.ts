import { type Response, type NextFunction, type Request } from "express";
import jwt from "jsonwebtoken";
import {
  //type AuthenticatedRequest,
  type UserPayload,
} from "../interfaces/interface.js";
//import { refresh } from "../controllers/authController.js";
import { authService } from "../services/authService.js";
const JWT_SECRET = process.env.PRIVATE_JWT_SECRET as string;

const authorizeMe = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.token;

    console.log("-------------------------- token--------------------------");
    console.log(req.cookies.token);
    if (!token) {
      return res.status(401).json({ message: "not authorized pls login" }); //! return expired bruh grrrr
    }

    // verify jwt
    const decoded = jwt.verify(token, JWT_SECRET, {
      algorithms: ["HS256"],
    }) as UserPayload;

    req.user = decoded;
    // send to controller
    next();
  } catch (error) {
    console.log(error);
    if (error instanceof jwt.TokenExpiredError) {
      // cant do error: any
      const refreshData = await handleRefreshLogic(req, res);
      req.user = refreshData as UserPayload;
      return next();
      //return res.status(401).json({ error: "EXPIRED" }); // must match data.error in index.ts $lib in the frontend
    }
    return res.status(403).json({ error: "INVALID" });
  }
};

export default authorizeMe;

export const handleRefreshLogic = async (req: Request, res: Response) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) throw new Error("RELOGIN_REQUIRED");

  const refreshData = await authService.refreshSession(refreshToken);

  const newAccessToken = jwt.sign(
    {
      userId: refreshData.userId,
      email: refreshData.email,
      role: refreshData.role,
    },
    JWT_SECRET,
    { expiresIn: "24h", algorithm: "HS256" },
  );

  res.cookie("token", newAccessToken, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    maxAge: 86400000,
  });

  return refreshData;
};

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
