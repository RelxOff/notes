import { type Request, type Response } from 'express';
import { createFolderSevice, getAllFolders } from '../services/folderService';
import { throwError } from '../middlewares/errorHandler.js';

export const getFolders = async (_req: Request, res: Response) => {
	try {
		const folders = await getAllFolders();
		res.json(folders);
	} catch (error) {
		throwError('folderController', error, 500);
		return res.status(500).json({ error: (error as Error).message });
	}
};

export const createFolder = async (req: Request, res: Response) => {
	try {
		console.log('createFolder called');
		const { name, parentId } = req.body;
		if (!name) {
			return res.status(400).json({ error: 'Folder name is required' });
		}
		const newFolder = await createFolderSevice(name, parentId || null);
		res.status(201).json(newFolder);
	} catch (error) {
		throwError('folderController', error, 500);
		return res.status(500).json({ error: (error as Error).message });
	}
};
