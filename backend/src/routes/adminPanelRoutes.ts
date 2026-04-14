import { Router } from "express";
import authorizeMe from "../middlewares/authentication.js";
import {
  getUsersController,
  getSharedLinksController,
} from "../controllers/adminPanel/usersController.js";

const router = Router();

router.use(authorizeMe);

router.get("/getUsers", getUsersController);
router.get("/getSharedLinks", getSharedLinksController);

export default router;
