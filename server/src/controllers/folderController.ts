import { type Request, type Response } from 'express';
import { createFolderSevice, getAllFolders } from '../services/folderService';
import { throwError } from '../middlewares/errorHandler.js';

export const getFolders = async (_req: Request, res: Response) => {
	try {
		const folders = await getAllFolders();
		res.status(200).json(folders);
	} catch (error) {
		throwError('folderController', error, 500);
		return res.status(500).json({ error: (error as Error).message });
	}
};

export const createFolder = async (req: Request, res: Response) => {
	try {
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

export default async function deleteFolder(req: Request, res: Response) {
	// req. body always empty here fix pls
	try {
		console.log(req.body);
		console.log(req.body.ids);
		const foldersIds: Array<number> = req.body.ids;
		for (let i = 0; i < foldersIds.length; i++) {
			console.log(foldersIds[i]);
		}
		console.log(foldersIds);
		console.log('deleteFolder called with folderIds:', foldersIds);
		if (!foldersIds || foldersIds.length < 0 || foldersIds === undefined) {
			return res.status(400).json({ error: 'No folder IDs provided for deletion' });
		}
	} catch (error) {
		throwError('folderController', error, 500);
		return res.status(500).json({ error: (error as Error).message });
	}
}
