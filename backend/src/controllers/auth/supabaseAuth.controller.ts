import type { Request, Response } from "express";
import { authService } from "../../services/auth/supabaseAuth.service.js";
import { AuthSchema } from "../../schema/auth.schema.js";

//! ZOD validation is missing
export const AuthController = {
  //! pepper the password
  //! add admin authentication key so nobody can register
  async register(req: Request, res: Response): Promise<Response> {
    try {
      const { email, password, username, key } = req.body;
      const confirmedPassowrd = req.body.password_verify;

      if (!email || !password || !username) {
        return res.status(400).json({ error: "missing inputs" });
      }

      if (password !== confirmedPassowrd) {
        throw new Error(
          "password error: password confirmed password dont match!!!",
        );
      }

      if (key !== process.env.REGISTRATION_GATE_KEY) {
        return res.status(403).json({
          error: "akey error: invalid registration key 😡",
        });
      }
      // verify user input
      const emailCheck = AuthSchema.shape.email.safeParse(email);
      // 1. validate email
      if (!emailCheck.success) {
        const message = emailCheck.error.issues[0]?.message ?? "invalid email";
        throw new Error(`email error: ${message}`);
      }
      const cleanEmail = emailCheck.data;

      // 2. validate username
      const userCheck = AuthSchema.shape.username.safeParse(username);
      if (!userCheck.success) {
        const message =
          userCheck.error.issues[0]?.message ?? "invalid username";
        throw new Error(`username error: ${message}`);
      }
      const cleanUsername = userCheck.data;

      // 3. validate password
      const passwordCheck = AuthSchema.shape.password.safeParse(password);
      if (!passwordCheck.success) {
        const message =
          passwordCheck.error.issues[0]?.message ?? "invalid password";
        throw new Error(`passowrd error: ${message}`);
      }
      const cleanPassword = passwordCheck.data;

      await authService.register(cleanEmail, cleanPassword, cleanUsername);

      return res.status(201).json({ message: "user created" });
    } catch (error) {
      if (error instanceof Error) {
        return res.status(500).json({ error: error.message });
      } else {
        return res
          .status(500)
          .json({ error: "supabase auth REGISTER error: unknown error" });
      }
    }
  },

  async login(req: Request, res: Response) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ error: "invalid input" });
      }
      // message has ? because it can be undefined and if so return generic error message

      // verify user input
      const emailCheck = AuthSchema.shape.email.safeParse(email);
      // 1. validate email
      if (!emailCheck.success) {
        const message = emailCheck.error.issues[0]?.message ?? "invalid email";
        throw new Error(`email error: ${message}`);
      }
      const cleanEmail = emailCheck.data;

      /* maybe connect session_id in refresh_tokens (in auth schema) to a device name like iphone 10
      const userAgent = req.headers["user-agent"] || "unknown";

      let deviceId = req.cookies.device_id;
      if (!isValidUUID(deviceId)) {
        deviceId = crypto.randomUUID();
      }

      res.cookie("device_id", deviceId, {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        maxAge: 365 * 24 * 60 * 60 * 1000, // 1 Jahr
      }); */

      const sessionData = await authService.login(cleanEmail, password);
      console.log(sessionData.access_token);
      console.log(sessionData.refresh_token);
      res.cookie("access_token", sessionData.access_token, {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        maxAge: 15 * 60 * 1000,
      });

      res.cookie("refresh_token", sessionData.refresh_token, {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        path: "/supabase-auth/refresh",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
      return res.status(200).json({
        message: "login successful",
        role: `${sessionData.user.app_metadata.role}`, // here it returns the role of the user
      });
    } catch (error) {
      return res.status(401).json({ error: (error as Error).message });
    }
  },

  async logoutLocal(req: Request, res: Response) {
    try {
      const accessToken = req.cookies.access_token;
      const refreshToken = req.cookies.refresh_token;

      const logoutResult = await authService.logoutLocal(
        accessToken,
        refreshToken,
      );
      if (logoutResult)
        throw new Error(`local log out failed: ${logoutResult.message}`);

      res.clearCookie("access_token", {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
      });
      res.clearCookie("refresh_token", {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        path: "/supabase-auth/refresh",
      });

      return res.status(200).json({ message: "local logout successfull" });
    } catch (error) {
      return res.status(500).json({ error: (error as Error).message });
    }
  },

  async logoutGlobal(req: Request, res: Response) {
    try {
      const accessToken = req.cookies.access_token;
      const refreshToken = req.cookies.refresh_token;

      const logoutResult = await authService.logoutGlobal(
        accessToken,
        refreshToken,
      );
      if (logoutResult)
        throw new Error(`global log out failed: ${logoutResult.message}`);

      res.clearCookie("access_token", {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
      });
      res.clearCookie("refresh_token", {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        path: "/supabase-auth/refresh",
      });

      return res.status(200).json({ message: "global logout successfull" });
    } catch (error) {
      return res.status(500).json({ error: (error as Error).message });
    }
  },

  async refresh(req: Request, res: Response) {
    try {
      const refreshToken = req.cookies.refresh_token;
      console.log("______ refresht token __________");
      console.log(refreshToken);
      if (!refreshToken) throw new Error("no refresh token");

      const session = await authService.refresh(refreshToken);
      if (!session) throw new Error("session expired: please login again");

      res.cookie("access_token", session.access_token, {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        maxAge: 15 * 60 * 1000,
      });
      res.cookie("refresh_token", session.refresh_token, {
        httpOnly: true,
        secure: true,
        path: "/supabase-auth/refresh",
        maxAge: 7 * 24 * 60 * 60 * 1000, // supabase doesnt return remaining time for the refresh token it only returns the refresh token value string
        //maxAge: session.expires_in * 1000, //! test this _______________________________________________________
      });

      return res.status(200).json({ message: "token refreshed" });
    } catch (error) {
      res.clearCookie("access_token", {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
      });
      res.clearCookie("refresh_token", {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        path: "/supabase-auth/refresh",
      });
      if (error instanceof Error) {
        return res.status(500).json({ error: error.message });
      } else {
        return res
          .status(500)
          .json({ error: "supabase auth REFRESH error: unknown error" });
      }
    }
  },
  async getUserRole(req: Request, res: Response) {
    console.log("test get user role");
    const user = req.user;
    if (!req.user) {
      return res.status(401).json({
        authenticated: false,
        message: "No valid session",
      });
    }
    console.log(user);
    return res.status(200).json({
      authenticated: true,
      role: user.role,
    });
  },
  /*
  async verifyIdentity(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "not authenticated" });
      }

      return res.status(200).json({
        authenticated: true,
        user: req.user,
      });
    } catch (error) {
      if (error instanceof Error) {
        return res.status(500).json({ error: error.message });
      }
      return res
        .status(500)
        .json({ error: "verification error: unknown error" });
    }
  },*/
};
