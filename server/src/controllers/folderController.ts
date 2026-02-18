import { type Request, type Response } from 'express';
import { createFolderSevice, renameFolderService } from '../services/folderService';
import { throwError } from '../middlewares/errorHandler.js';

// all without data saved only datasets in database changes no storage attached yet

export async function createFolder(req: Request, res: Response) {
	try {
		const { name, parentId } = req.body;
		if (!name) {
			return throwError('folderController-createFolder', 'Folder name is required', 400, res);
		}
		const newFolder = await createFolderSevice(name, parentId || null);
		if (newFolder.error) {
			return throwError(
				'folderController-createFolder',
				'Error creating folder: ' + newFolder.error,
				newFolder.statusCode,
				res
			);
		}
		return res.status(newFolder.statusCode).json(newFolder.data);
	} catch (error) {
		return throwError(
			'folderController-createFolder',
			'couldnt create folder \n' + error,
			500,
			res
		);
	}
}

export async function renameFolder(req: Request, res: Response) {
	try {
		if (!req.body.folderId || !req.body.newName) {
			return throwError('folderController-renameFolder', 'id new name are required', 400, res);
		}
		const serviceResult = await renameFolderService(
			req.body.folderId,
			req.body.newName,
			req.body.parentFolderId
		);
		if (serviceResult.error) {
			return throwError(
				'folderController-renameFolder',
				'Error renaming folder: ' + serviceResult.error,
				serviceResult.status,
				res
			);
		}
		return res.status(serviceResult.status).json(serviceResult.data);
	} catch (error) {
		return throwError(
			'folderController-renameFolder',
			'couldnt rename folder \n' + error,
			500,
			res
		);
	}
}
