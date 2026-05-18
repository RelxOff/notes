import { Router } from "express";
import { fmFolderController } from "../controllers/fm/folderController.js";
import { verifyJwt } from "../middlewares/supabaseAuth.js";
import { fmFileController } from "../controllers/fm/fileController.js";
import { fmDataController } from "../controllers/fm/otherController.js";
import { uploadMiddleware } from "../middlewares/multer.js";

const router = Router();

router.use(verifyJwt);

//folder
router.post("/create-folder", fmFolderController.create);
router.put("/rename-folder", fmFolderController.rename);

//file
router.post("/create-file", fmFileController.create); // for + button in frontend
router.put("/rename-file", fmFileController.rename);

//other
router.post(
  "/upload-multiple-files",
  uploadMiddleware.array("files"),
  fmFileController.uploadMultiple,
);
router.delete("/delete-any", fmDataController.deleteAny); // maybe rename to delete
router.post("/move-data", fmDataController.move);
// todo check if the second line is needed so the path can be null
router.get("/get-all-data-in-folder/*path", fmDataController.getAllInFolder);
router.get("/get-all-data-in-folder", fmDataController.getAllInFolder); // for root because path = null
router.get("/get-all-data", fmDataController.getAll);
router.get("/getStorageMetadata", fmDataController.getStorageMetadata);
// todo check if the second line is needed so the id can be null
router.get("/geFolderInfo/:id", fmDataController.getFolderInfo);
router.get("/geFolderInfo/", fmDataController.getFolderInfo); //so /:id can be null
router.get("/download/:id", fmDataController.download);

router.put("/copy", fmDataController.copy);

export default router;
