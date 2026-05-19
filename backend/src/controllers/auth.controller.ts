import { type Request, type Response } from "express";
import jwt from "jsonwebtoken";
import { authService } from "../services/auth.service.js";
import type { AuthenticatedRequest } from "../interfaces/auth.interface.js";
import { validate as isValidUUID } from "uuid";

// secret to variable + existance check
const JWT_SECRET = process.env.PRIVATE_JWT_SECRET as string;
if (!JWT_SECRET) {
  throw new Error("no jwt secret defined");
}

// register user
export const register = async (req: Request, res: Response) => {
  try {
    //return res.status(401).json("you are not authorized to create an account"); // remove if wantend but now nobody can create a new account

    const { email, password, username, key } = req.body;
    // key is a 64 character string which conatins a-z A-Z and 0-9
    // the key is only know to the admin and therefore only admins can create a user
    if (key !== process.env.REGISTRATION_GATE_KEY) {
      return res.status(403).json({
        error: "access denied",
      });
    }
    // check input
    if (!email || !password || !username) {
      return res
        .status(400)
        .json({ message: "no password, email and or username" });
    }

    // checks if username amd email already exist
    const checkEmail = await authService.findExistingEmail(email);
    if (checkEmail) {
      return res.status(400).json({ message: "invalid input" });
    }
    const checkUsername = await authService.findExistingUsername(username);
    if (checkUsername) {
      return res.status(400).json({ message: "invalid input" });
    }

    // create user
    const result = await authService.createUser(email, password, username);
    if (result.error) {
      console.log(result);
      throw new Error(result.error);
    }
    return res
      .status(201)
      .json({ message: "register successful | now log yourself in" });
  } catch (error) {
    console.error("register error: ", error);
    return res.status(500).json({ message: `register error: ${error}` });
  }
};

// login user
export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const userAgent = req.headers["user-agent"] || "unknown";

    // check input
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "no email and or password given" });
    }
    // find user
    const user = await authService.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: "invalid input" });
    }

    // verify password
    const isPasswordCorrect = await authService.verifyPassword(
      password,
      user.password_hash,
    );
    if (!isPasswordCorrect) {
      return res.status(401).json({ message: "invalid input" });
    }
    // get user role
    const role = await authService.getVerificationDetails(user.id, user.email);
    // create jwt token for frontend and sign with own secret
    const token = jwt.sign(
      {
        sub: user.id,
        userId: user.id,
        email: user.email,
        role: role.user.role,
        // role: "authenticated", should be this because of supabase deafult shit thing idk
        app_role: role.user.role,
      },
      JWT_SECRET,
      {
        expiresIn: "15min",
        algorithm: "HS256",
        //issuer: "https://your-project.supabase.co/auth/v1",
        //audience: "authenticated", base thing for supabase idk
      },
    );

    let deviceId = req.cookies.device_id;
    if (!isValidUUID(deviceId)) {
      deviceId = crypto.randomUUID();
    }

    res.cookie("device_id", deviceId, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      maxAge: 365 * 24 * 60 * 60 * 1000, // 1 year
    });

    // create the refresh token in the database
    const refreshToken = await authService.createRefreshToken(
      user.id,
      deviceId,
      userAgent,
    );

    // create the auth cookie only 15min
    res.cookie("token", token, {
      httpOnly: true, // brevent XSS and JavaScript access
      secure: true, // only https for transaction
      sameSite: "strict", // brevent CSRF | only send cookie if request from own domain
      maxAge: 24 * 60 * 60 * 1000, // cookie expires after 15min but still sent to every request 24h after creation
    });

    // create refresh cookie as a cookie for 7 days
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      path: "/auth/refresh",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      message: "login successful",
      /*user: { username: user.username, email: user.email },
       */
      role: `${user.role}`, // here it returns the role of the user
    });
  } catch (error) {
    console.error("login error: ", error);
    return res.status(500).json({ message: "login error" });
  }
};

// logout user
export const logout = async (req: Request, res: Response) => {
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: "strict",
    secure: true,
  });
  res.clearCookie("refreshToken", {
    httpOnly: true,
    sameSite: "strict",
    secure: true,
    path: "/auth/refresh",
  });
  const refreshToken = req.cookies.refreshToken;
  const dbDelete = await authService.deleteRefreshTokenInDB(refreshToken);
  if (!dbDelete)
    return res.status(500).json({ message: "logout UNsuccessful" });
  return res.status(200).json({ message: "logout successful" });
};

export const verifyUser = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) throw new Error("req.user undefined");
    const result = await authService.getVerificationDetails(
      req.user.userId,
      req.user.email,
    );

    // idk what to return for now only username ig
    return res.status(200).json({
      authenticated: true,
      /*
      username: result.user.username,
      email: result.user.email,
      */
      role: result.user.role,
    });
  } catch (error) {
    console.log(error);
    return res.status(401).json({ error: "verification failed" });
  }
};

export const refresh = async (req: Request, res: Response) => {
  const refreshToken = req.cookies.refreshToken;
  const deviceId = req.cookies.device_id;
  const userAgent = req.headers["user-agent"] || "unknown";
  const accessToken = req.cookies.token;

  try {
    if (!refreshToken || !deviceId) {
      throw new Error("MISSING_IDENTIFIERS");
    }
    // check if user type auth/refresh in url bar in browser
    if (req.headers["sec-fetch-mode"] === "navigate") {
      return res.status(403).send("Manual navigation not allowed");
    }
    if (accessToken) {
      try {
        // if the access token exist check if it came from us and if not then it throws an error and then throws another one with reuse detected
        jwt.verify(accessToken, JWT_SECRET, { ignoreExpiration: true });
      } catch (error) {
        console.log(error);
        throw new Error("REUSE_DETECTED", { cause: error });
      }
    }
    console.log(
      "--------------------------refresh token--------------------------",
    );
    console.log(refreshToken);

    const refreshData = await authService.refreshSession(
      refreshToken,
      deviceId,
      userAgent,
    );

    const newAccessToken = jwt.sign(
      {
        userId: refreshData.userId,
        email: refreshData.email,
        role: refreshData.role,
      },
      JWT_SECRET,
      { expiresIn: "15min", algorithm: "HS256" },
    );

    res.cookie("token", newAccessToken, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      maxAge: 24 * 60 * 60 * 1000,
    });

    const remainingTimeInMs =
      new Date(refreshData.expires_at).getTime() - Date.now();

    //res.clearCookie("refreshToken", { path: "/auth/refresh" }); // dont think its needed because it overrides
    res.cookie("refreshToken", refreshData.newRefreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      path: "/auth/refresh", // only send to auth/refresh path
      maxAge: remainingTimeInMs,
    });

    return res.status(200).json({ success: true });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "REUSE_DETECTED") {
        await authService.deleteRefreshTokenInDB(deviceId);
        res.clearCookie("token", {
          httpOnly: true,
          sameSite: "strict",
          secure: true,
        });
        res.clearCookie("refreshToken", {
          httpOnly: true,
          sameSite: "strict",
          secure: true,
          path: "/auth/refresh",
        });
        return res.status(403).json({ error: "SESSION_COMPROMISED" });
      } else if (error.message === "REFRESH_EXPIRED") {
        return res.status(401).json({
          error: "SESSION_ENDED",
          message: "last login 7 days ago | you need to login again",
        });
      } else if (error.message === "USER_NOT_FOUND") {
        return res.status(404).json({ error: "USER_NOT_FOUND" });
      }
    }

    console.error(error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};
