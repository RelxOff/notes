import { type Request, type Response } from "express";
import jwt from "jsonwebtoken";
import { authService } from "../services/authService.js";
import { type AuthenticatedRequest } from "../interfaces/interface.js";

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
      return res.status(400).json({ message: "the email already exists" });
    }
    const checkUsername = await authService.findExistingUsername(username);
    if (checkUsername) {
      return res.status(400).json({ message: "the username already exists" });
    }

    // create user
    await authService.createUser(email, password, username);

    return res
      .status(201)
      .json({ message: "register successful | now log yourself in" });
  } catch (error) {
    console.error("register error: ", error);
    return res.status(500).json({ message: "register error" });
  }
};

// login user
export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // check input
    if (!email || !password) {
      return res.status(400).json({ message: "no email and or password" });
    }
    // find user
    const user = await authService.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: "wrong email" });
    }

    // verify password
    const isPasswordCorrect = await authService.verifyPassword(
      password,
      user.password_hash,
    );
    if (!isPasswordCorrect) {
      return res.status(401).json({ message: "wrong password" });
    }

    // create jwt token for frontend and sign with own secret
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: "24h",
    });

    res.cookie("token", token, {
      httpOnly: true, // brevent XSS and JavaScript access
      secure: true, // only https for transaction
      sameSite: "strict", // brevent CSRF | only send cookie if request from own domain
      maxAge: 86400000, // 24 * 60 * 60 * 1000 => 24 hours valid before you need to login again
    });

    return res.status(200).json({
      message: "login successful",
      user: { username: user.username, email: user.email },
      role: `${user.role}`, // here it returns the role of the user
    });
  } catch (error) {
    console.error("login error: ", error);
    return res.status(500).json({ message: "login error" });
  }
};

// logout user
export const logout = (req: Request, res: Response) => {
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: "strict",
    secure: true,
  });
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
      username: result.user.username,
      email: result.user.email,
      role: result.user.role,
    });
  } catch (error) {
    console.log(error);
    return res.status(401).json({ error: "Verification failed" });
  }
};
