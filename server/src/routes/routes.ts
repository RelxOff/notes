import { Router } from 'express';
import { createFolder, renameFolder } from '../controllers/folderController.js';
import authorizeMe from '../middlewares/authentication.js';
import {
	createFile,
	renameFile,
	//uploadFile,
	uploadMultipleFiles
} from '../controllers/fileController.js';
import {
	getAllDataInFolder,
	deleteAny,
	moveData,
	getStorageMetadata,
	getFolderInfo,
	getAllData
} from '../controllers/otherController.js';
import { uploadMiddleware } from '../middlewares/multer.js';

const router = Router();

router.use(authorizeMe);

//folder
// router.get('/get-folders', getFolders);
router.post('/create-folders', createFolder);
// router.delete('/delete-folders', deleteFolder); --> delete any exists
router.put('/rename-folder', renameFolder);

//file
// router.get('/get-files', getFiles);
router.post('/create-file', createFile); // for + button in frontend
// router.delete('/delete-files', deleteFiles);
router.put('/rename-file', renameFile);

//other
//router.post('/upload-file', uploadFile);
//router.post('/upload-file', uploadMiddleware.single('file'), uploadFile);
router.post('/upload-multiple-files', uploadMiddleware.array('files'), uploadMultipleFiles);
router.delete('/delete-any', deleteAny); // maybe rename to delete
router.post('/move-data', moveData);
router.get('/get-all-data-in-folder', getAllDataInFolder);
router.get('/get-all-data', getAllData);
router.get('/getStorageMetadata', getStorageMetadata);

router.get('/geFolderInfo/:id', getFolderInfo);
router.get('/geFolderInfo/', getFolderInfo); //so /:id can be null

export default router;
