import { Router } from "express";
import { getSharedLinkContentController } from "../controllers/public/sharedLinkController.js";

const router = Router();

// shared Links
router.get("/:token", getSharedLinkContentController);

export default router;
