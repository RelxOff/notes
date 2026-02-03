import { Router } from 'express';
import {
	createFolder,
	getFolders,
	deleteFolder,
	renameFolder
} from '../controllers/folderController.js';
import authorizeMe from '../middlewares/authentication.js';

const router = Router();

router.use(authorizeMe);
router.get('/get-folders', getFolders);
router.post('/create-folders', createFolder);
router.delete('/delete-folders', deleteFolder);
router.put('/rename-folder', renameFolder);

export default router;
