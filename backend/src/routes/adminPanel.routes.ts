import { Router } from "express";
import { verifyJwt } from "../middlewares/supabaseAuth.middleware.js";
import { isAdmin } from "../middlewares/authentication.middleware.js";
import { userController } from "../controllers/adminPanel/users.controller.js";
import { sharedLinkController } from "../controllers/adminPanel/sharedLinks.controller.js";

const adminPanelRoutes = Router();

// admin only access to these routes
adminPanelRoutes.use(verifyJwt, isAdmin);

// users route
adminPanelRoutes.get("/getUsers", userController.getAll);
adminPanelRoutes.delete("/delete-user/:id", userController.delete);
adminPanelRoutes.post("/change-user-role/:id", userController.changeRole);

// shared links route
adminPanelRoutes.get("/getSharedLinks", sharedLinkController.getAll);
adminPanelRoutes.delete("/delete-link/:id", sharedLinkController.delete);

export default adminPanelRoutes;
