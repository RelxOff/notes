import { Router } from 'express';
import {
	createFolder,
	getFolders,
	deleteFolder,
	renameFolder
} from '../controllers/folderController.js';
import authorizeMe from '../middlewares/authentication.js';
import {
	createFile,
	deleteFiles,
	getFiles,
	renameFile,
	//uploadFile,
	uploadMultipleFiles
} from '../controllers/fileController.js';
import { getAllData, deleteAny, moveData } from '../controllers/otherController.js';
import { uploadMiddleware } from '../middlewares/multer.js';

const router = Router();

router.use(authorizeMe);

//folder
router.get('/get-folders', getFolders);
router.post('/create-folders', createFolder);
router.delete('/delete-folders', deleteFolder);
router.put('/rename-folder', renameFolder);
//file
router.get('/get-files', getFiles);
router.post('/create-file', createFile); // for + button in frontend
router.delete('/delete-files', deleteFiles); // need to test if still relevant after creating delete any
router.put('/rename-file', renameFile);

//router.post('/upload-file', uploadFile);
//router.post('/upload-file', uploadMiddleware.single('file'), uploadFile);
router.post('/upload-multiple-files', uploadMiddleware.array('files'), uploadMultipleFiles);
router.delete('/delete-any', deleteAny);
router.post('/move-data', moveData);

//other
router.get('/getAll', getAllData);

export default router;
