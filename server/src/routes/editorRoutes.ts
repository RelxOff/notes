import { Router } from 'express';
import { getTreeStructure } from '../controllers/md/otherController.js';
import { createFolder, deleteFolder } from '../controllers/md/folderController.js';

const router = Router();

// Editor/ MD Routes
router.get('/tree', getTreeStructure);
router.post('/create-folder/:id', createFolder);
router.delete('/delete-folder/:id', deleteFolder);

export default router;
