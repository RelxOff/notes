import { Router } from "express";
import {
  publicLimiter,
  apiLimiter,
  authLimiter,
} from "../middlewares/rateLimit";
import publicRoutes from "./publicRoutes";
import routes from "./routes"; // todo rename to core
import editorRoutes from "./editorRoutes";
import authRoutes from "./authRoutes";
import adminPanelRoutes from "./adminPanelRoutes";
import supabaseAuthRoutes from "./supabaseAuthRoutes";
import testRouter from "./test.route";

const mainRouter = Router();

mainRouter.use("/share", publicLimiter, publicRoutes);
mainRouter.use("/api", apiLimiter, routes);
mainRouter.use("/editor-api", apiLimiter, editorRoutes);
mainRouter.use("/auth", authLimiter, authRoutes);
mainRouter.use("/admin", authLimiter, adminPanelRoutes);

mainRouter.use("/supabase-auth", supabaseAuthRoutes);

mainRouter.use("/test", testRouter);

export default mainRouter;
