import { Router } from "express";
import { verifyJwt } from "../middlewares/supabaseAuth.js";
import { isAdmin } from "../middlewares/authentication.js";
import { userController } from "../controllers/adminPanel/usersController.js";
import { sharedLinkController } from "../controllers/adminPanel/sharedLinksController.js";

const router = Router();

// admin only access to these routes
router.use(verifyJwt, isAdmin);

// users route
router.get("/getUsers", userController.getAll);
router.delete("/delete-user/:id", userController.delete);
router.post("/change-user-role/:id", userController.changeRole);

// shared links route
router.get("/getSharedLinks", sharedLinkController.getAll);
router.delete("/delete-link/:id", sharedLinkController.delete);

export default router;
