import { Router } from "express";
import { AuthController } from "../controllers/auth/supabaseAuthController.js";
import { verifyJwt } from "../middlewares/supabaseAuth";

const router = Router();

router.post("/register", AuthController.register);
router.post("/login", AuthController.login);
router.post("/refresh", AuthController.refresh);

router.get("/verify", verifyJwt, AuthController.getUserRole);
//router.get("/get-user-role", verifyJwt, AuthController.getUserRole);

router.post("/logout-global", AuthController.logoutGlobal);
router.post("/logout-local", AuthController.logoutLocal);

export default router;
