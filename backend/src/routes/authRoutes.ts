import { Router } from "express";
import {
  login,
  register,
  logout,
  verifyUser,
  refresh,
} from "../controllers/authController.js";
import authorizeMe from "../middlewares/authentication.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/verify", authorizeMe, verifyUser);
router.post("/refresh", refresh);

export default router;
