import { Router } from "express";
import { publicSharedLinkController } from "../controllers/public/sharedLinkController.js";

const router = Router();

// shared Links
router.get("/:token", publicSharedLinkController.getContent);

export default router;
