import { Router } from "express";
import {
  publicLimiter,
  apiLimiter,
  authLimiter,
} from "../middlewares/rateLimit.middleware.js";
import publicRoutes from "./public.routes.js";
import fmRoutes from "./fm.routes.js";
import editorRoutes from "./editorRoutes.js";
import authRoutes from "./auth.routes.js";
import adminPanelRoutes from "./adminPanel.routes.js";
import supabaseAuthRoutes from "./supabaseAuth.routes.js";
import testRouter from "./test.route.js";

const mainRouter = Router();

mainRouter.use("/share", publicLimiter, publicRoutes);
mainRouter.use("/api", apiLimiter, fmRoutes);
mainRouter.use("/editor-api", apiLimiter, editorRoutes);
mainRouter.use("/auth", authLimiter, authRoutes);
mainRouter.use("/admin", authLimiter, adminPanelRoutes);

mainRouter.use("/supabase-auth", supabaseAuthRoutes);

mainRouter.use("/test", testRouter);

export default mainRouter;
