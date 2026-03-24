import { Router } from 'express';
import { getTreeStructure } from '../controllers/md/otherController.js';
import { createFolder } from '../controllers/md/folderController.js';

const router = Router();

// Editor/ MD Routes
router.get('/tree', getTreeStructure);
router.post('/create-folder', createFolder);

export default router;
