import { Router } from "express";
import { mdOtherController } from "../controllers/md/other.controller.js";
import { mdFolderController } from "../controllers/md/folder.controller.js";
import { mdFileController } from "../controllers/md/file.controller.js";
import { verifyJwt } from "../middlewares/supabaseAuth.middleware.js";
import { mdSharedLinkController } from "../controllers/md/sharedLinks.controller.js";

const router = Router();

router.use(verifyJwt);

// Other
router.get("/tree", mdOtherController.getTreeStructure);
router.post("/swap-sort-order", mdOtherController.swapSortOrder);

// Folder
router.post("/create-folder/", mdFolderController.create);
router.delete("/delete-folder/:id", mdFolderController.delete);
router.put("/rename-folder/:id", mdFolderController.rename);

// File
router.post("/create-file/", mdFileController.create);
router.delete("/delete-file/:id", mdFileController.delete);
router.put("/rename-file/:id", mdFileController.rename);
router.get("/get-file-content/:id", mdFileController.getContent);
router.put("/save-file-content/:id", mdFileController.saveContent);
router.get("/download/:id", mdFileController.download);

// shared links
router.post("/create-shared-link", mdSharedLinkController.create);

export default router;
