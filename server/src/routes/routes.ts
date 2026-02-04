import { Router } from 'express';
import {
	createFolder,
	getFolders,
	deleteFolder,
	renameFolder
} from '../controllers/folderController.js';
import authorizeMe from '../middlewares/authentication.js';
import { createFile, deleteFiles, getFiles, renameFile } from '../controllers/fileController.js';

const router = Router();

router.use(authorizeMe);
//folder
router.get('/get-folders', getFolders);
router.post('/create-folders', createFolder);
router.delete('/delete-folders', deleteFolder);
router.put('/rename-folder', renameFolder);
//file
router.get('/get-files', getFiles);
router.post('/create-file', createFile);
router.delete('/delete-files', deleteFiles);
router.put('/rename-file', renameFile);
export default router;
