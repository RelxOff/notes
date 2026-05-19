import { Router } from "express";
import { publicSharedLinkController } from "../controllers/public/sharedLink.controller.js";

const publicRoutes = Router();

// shared Links
publicRoutes.get("/:token", publicSharedLinkController.getContent);

export default publicRoutes;
