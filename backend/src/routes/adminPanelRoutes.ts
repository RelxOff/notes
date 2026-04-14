import { Router } from "express";
import authorizeMe from "../middlewares/authentication.js";
import {
  deleteUserController,
  getUsersController,
} from "../controllers/adminPanel/usersController.js";
import { getSharedLinksController } from "../controllers/adminPanel/sharedLinksController.js";

const router = Router();

router.use(authorizeMe);

// users route
router.get("/getUsers", getUsersController);
router.delete("/delete-user/:id", deleteUserController);

// shared links route
router.get("/getSharedLinks", getSharedLinksController);

export default router;
