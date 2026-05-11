import { Router } from "express";
import { verifyJwt } from "../middlewares/supabaseAuth.js";
import { isAdmin } from "../middlewares/authentication.js";
import {
  changeUserRoleController,
  deleteUserController,
  getUsersController,
} from "../controllers/adminPanel/usersController.js";
import {
  deleteSharedLinkController,
  getSharedLinksController,
} from "../controllers/adminPanel/sharedLinksController.js";

const router = Router();

// admin only access to these routes
router.use(verifyJwt, isAdmin);

// users route
router.get("/getUsers", getUsersController);
router.delete("/delete-user/:id", deleteUserController);
router.post("/change-user-role/:id", changeUserRoleController);

// shared links route
router.get("/getSharedLinks", getSharedLinksController);
router.delete("/delete-link/:id", deleteSharedLinkController);

export default router;
