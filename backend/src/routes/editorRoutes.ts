import { Router } from "express";
import {
  getTreeStructure,
  swapSortOrder,
} from "../controllers/md/otherController.js";
import {
  createFolder,
  deleteFolder,
  renameFolder,
} from "../controllers/md/folderController.js";
import {
  createFile,
  deleteFile,
  downloadFile,
  getFileContent,
  renameFile,
  saveFileContent,
} from "../controllers/md/fileController.js";
import authorizeMe from "../middlewares/authentication.js";
import { createSharedLinksController } from "../controllers/md/sharedLinksController.js";

const router = Router();

router.use(authorizeMe);

// Other
router.get("/tree", getTreeStructure);
router.post("/swap-sort-order", swapSortOrder);

// Folder
router.post("/create-folder/", createFolder);
router.delete("/delete-folder/:id", deleteFolder);
router.put("/rename-folder/:id", renameFolder);

// File
router.post("/create-file/", createFile);
router.delete("/delete-file/:id", deleteFile);
router.put("/rename-file/:id", renameFile);
router.get("/get-file-content/:id", getFileContent);
router.put("/save-file-content/:id", saveFileContent);
router.get("/download/:id", downloadFile);

// shared links
router.post("/create-shared-link", authorizeMe, createSharedLinksController);

export default router;
