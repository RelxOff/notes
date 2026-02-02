import { type Request, type Response } from 'express';
import deleteFolderService, { createFolderSevice, getAllFolders } from '../services/folderService';
import { throwError } from '../middlewares/errorHandler.js';

export const getFolders = async (_req: Request, res: Response) => {
	try {
		res.status(200).json(await getAllFolders(res));
	} catch (error) {
		return throwError('folderController-getFolders', 'couldnt get folders \n' + error, 500, res);
	}
};

export const createFolder = async (req: Request, res: Response) => {
	try {
		const { name, parentId } = req.body;
		if (!name) {
			return throwError('folderController-createFolder', 'Folder name is required', 400, res);
		}
		res.status(201).json(await createFolderSevice(name, parentId || null, res));
	} catch (error) {
		return throwError(
			'folderController-createFolder',
			'couldnt create folder \n' + error,
			500,
			res
		);
	}
};

export default async function deleteFolder(req: Request, res: Response) {
	try {
		console.log(req.body);
		const foldersIds: Array<number> = req.body.ids;
		if (!foldersIds || foldersIds.length < 0 || foldersIds === undefined) {
			throwError('folderController-deleteFolder', 'No folder IDs provided for deletion', 400, res);
		}
		return res.status(200).json(await deleteFolderService(foldersIds, res));
	} catch (error) {
		return throwError(
			'folderController-deleteFolder',
			'couldnt delete folders \n' + error,
			500,
			res
		);
	}
}
