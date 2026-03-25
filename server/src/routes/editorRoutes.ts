import { Router } from 'express';
import { getTreeStructure } from '../controllers/md/otherController.js';
import { createFolder, deleteFolder, renameFolder } from '../controllers/md/folderController.js';

const router = Router();

// Other
router.get('/tree', getTreeStructure);

// Folder
router.post('/create-folder/:id', createFolder);
router.delete('/delete-folder/:id', deleteFolder);
router.put('/rename-folder/:id', renameFolder);

export default router;
