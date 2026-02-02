import { Router } from 'express';
import deleteFolder, { createFolder, getFolders } from '../controllers/folderController.js';
import authorizeMe from '../middlewares/authentication.js';

const router = Router();

router.use(authorizeMe);
router.get('/get-folders', getFolders);
router.post('/create-folders', createFolder);
router.delete('/delete-folders', deleteFolder);

export default router;
