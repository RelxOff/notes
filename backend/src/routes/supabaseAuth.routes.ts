import { Router } from "express";
import { AuthController } from "../controllers/auth/supabaseAuth.controller.js";
import { verifyJwt } from "../middlewares/supabaseAuth.middleware.js";

const supabaseAuthRoutes = Router();

supabaseAuthRoutes.post("/register", AuthController.register);
supabaseAuthRoutes.post("/login", AuthController.login);
supabaseAuthRoutes.post("/refresh", AuthController.refresh);

supabaseAuthRoutes.get("/verify", verifyJwt, AuthController.getUserRole);
//router.get("/get-user-role", verifyJwt, AuthController.getUserRole);

supabaseAuthRoutes.post("/logout-global", AuthController.logoutGlobal);
supabaseAuthRoutes.post("/logout-local", AuthController.logoutLocal);

export default supabaseAuthRoutes;
