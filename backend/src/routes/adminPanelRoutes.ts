import { Router } from "express";
import authorizeMe from "../middlewares/authentication.js";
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
router.use(authorizeMe, isAdmin);

// users route
router.get("/getUsers", isAdmin, getUsersController);
router.delete("/delete-user/:id", deleteUserController);
router.post("/change-user-role/:id", changeUserRoleController);

// shared links route
router.get("/getSharedLinks", getSharedLinksController);
router.delete("/delete-link/:id", deleteSharedLinkController);

export default router;
