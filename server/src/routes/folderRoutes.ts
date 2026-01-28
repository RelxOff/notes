import { Router } from 'express';
import { getFolders } from '../controllers/folderController.js';

const router = Router();

router.get('/folders', getFolders);

export default router;
