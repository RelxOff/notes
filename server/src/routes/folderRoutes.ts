import { Router } from 'express';
import { getFolders } from '../controllers/folderController.js';
import authorizeMe from '../middlewares/authentication.js';

const router = Router();

router.use(authorizeMe);
router.get('/folders', getFolders);

export default router;
