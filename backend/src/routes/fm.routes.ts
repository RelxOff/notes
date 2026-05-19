import { Router } from "express";
import { fmFolderController } from "../controllers/fm/folder.controller.js";
import { verifyJwt } from "../middlewares/supabaseAuth.middleware.js";
import { fmFileController } from "../controllers/fm/file.controller.js";
import { fmDataController } from "../controllers/fm/other.controller.js";
import { uploadMiddleware } from "../middlewares/multer.middleware.js";

const fmRouter = Router();

fmRouter.use(verifyJwt);

//folder
fmRouter.post("/create-folder", fmFolderController.create);
fmRouter.put("/rename-folder", fmFolderController.rename);

//file
fmRouter.post("/create-file", fmFileController.create); // for + button in frontend
fmRouter.put("/rename-file", fmFileController.rename);

//other
fmRouter.post(
  "/upload-multiple-files",
  uploadMiddleware.array("files"),
  fmFileController.uploadMultiple,
);
fmRouter.delete("/delete-any", fmDataController.deleteAny); // maybe rename to delete
fmRouter.post("/move-data", fmDataController.move);
// todo check if the second line is needed so the path can be null
fmRouter.get("/get-all-data-in-folder/*path", fmDataController.getAllInFolder);
fmRouter.get("/get-all-data-in-folder", fmDataController.getAllInFolder); // for root because path = null
fmRouter.get("/get-all-data", fmDataController.getAll);
fmRouter.get("/getStorageMetadata", fmDataController.getStorageMetadata);
// todo check if the second line is needed so the id can be null
fmRouter.get("/geFolderInfo/:id", fmDataController.getFolderInfo);
fmRouter.get("/geFolderInfo/", fmDataController.getFolderInfo); //so /:id can be null
fmRouter.get("/download/:id", fmDataController.download);

fmRouter.put("/copy", fmDataController.copy);

export default fmRouter;
