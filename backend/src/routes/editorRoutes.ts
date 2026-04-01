import { Router } from "express";
import { getTreeStructure } from "../controllers/md/otherController.js";
import {
  createFolder,
  deleteFolder,
  renameFolder,
} from "../controllers/md/folderController.js";
import {
  createFile,
  deleteFile,
  getFileContent,
  renameFile,
  saveFileContent,
} from "../controllers/md/fileController.js";

const router = Router();

// Other
router.get("/tree", getTreeStructure);

// Folder
router.post("/create-folder/:id", createFolder);
router.delete("/delete-folder/:id", deleteFolder);
router.put("/rename-folder/:id", renameFolder);

// File
router.post("/create-file/:id", createFile);
router.delete("/delete-file/:id", deleteFile);
router.put("/rename-file/:id", renameFile);
router.get("/get-file-content/:id", getFileContent);
router.put("/save-file-content/:id", saveFileContent);

export default router;
