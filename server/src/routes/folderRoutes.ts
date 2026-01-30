import { Router } from 'express';
import deleteFolder, { createFolder, getFolders } from '../controllers/folderController.js';
import authorizeMe from '../middlewares/authentication.js';

const router = Router();

router.use(authorizeMe);
router.get('/folders', getFolders);
router.post('/folders', createFolder);
router.delete('/folders', deleteFolder);

export default router;
