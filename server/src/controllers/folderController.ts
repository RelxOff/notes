import { type Request, type Response } from 'express';
import { getAllFolders } from '../services/folderService';
import { throwError } from '../middlewares/errorHandler.js';
import { error } from 'console';

export const getFolders = async (_req: Request, res: Response) => {
	try {
		const folders = await getAllFolders();
		res.json(folders);
	} catch (error: unknown) {
		throwError('folderController', error, 500);
		return res.status(500).json({ error: (error as Error).message });
	}
};

export const createFolder = async (req: Request, res: Response) => {
	try {
		const { name, parentId } = req.body;
		if (!name) {
			throwError('folderController', 'Folder name is required \n' + error, 400);
		}
		const newFolder = await createFolder(name, parentId || null);
		res.status(201).json(newFolder);
	} catch (error) {
		throwError('folderController', error, 500);
		return res.status(500).json({ error: (error as Error).message });
	}
};
