import { Router } from 'express';
import { createFolder, renameFolder } from '../controllers/folderController.js';
import authorizeMe from '../middlewares/authentication.js';
import { createFile, renameFile, uploadMultipleFiles } from '../controllers/fileController.js';
import {
	getAllDataInFolder,
	deleteAny,
	moveData,
	getStorageMetadata,
	getFolderInfo,
	getAllData,
	downloadData,
	copyData
} from '../controllers/otherController.js';
import { uploadMiddleware } from '../middlewares/multer.js';
import { getTreeStructure } from '../controllers/md/otherController.js';
import { createMDFolder } from '../controllers/md/folderController.js';

const router = Router();

router.use(authorizeMe);

//folder
router.post('/create-folder', createFolder);
router.put('/rename-folder', renameFolder);

//file
router.post('/create-file', createFile); // for + button in frontend
router.put('/rename-file', renameFile);

//other
router.post('/upload-multiple-files', uploadMiddleware.array('files'), uploadMultipleFiles);
router.delete('/delete-any', deleteAny); // maybe rename to delete
router.post('/move-data', moveData);
router.get('/get-all-data-in-folder/*path', getAllDataInFolder);
router.get('/get-all-data-in-folder', getAllDataInFolder); // for root because id = null
router.get('/get-all-data', getAllData);
router.get('/getStorageMetadata', getStorageMetadata);

router.get('/geFolderInfo/:id', getFolderInfo);
router.get('/geFolderInfo/', getFolderInfo); //so /:id can be null
router.get('/download/:id', downloadData);

router.put('/copy', copyData);

// Editor/ MD Routes
router.get('/tree', getTreeStructure);
router.post('/create-folder', createMDFolder);

export default router;
