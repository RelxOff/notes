import { type Request, type Response } from 'express';
import { createFolderSevice, renameFolderService } from '../services/folderService';
import { throwError } from '../middlewares/errorHandler.js';
// all without data saved only datasets in database changes no storage attached yet

export async function createFolder(req: Request, res: Response) {
	try {
		const payload = req.body;
		if (!('name' in payload) || !('parent' in payload) || !('date' in payload)) {
			return throwError(
				'fileController-createFile',
				'data in the body is missing or wrong',
				400,
				res
			);
		}
		const name = req.body.name;
		const parent = req.body.parent;
		const date = req.body.date;
		const newFolder = await createFolderSevice(name, parent || null, date);
		if (newFolder.error) {
			return throwError(
				'folderController-createFolder',
				'Error creating folder: ' + newFolder.error,
				newFolder.status,
				res
			);
		} else if (!newFolder.error) {
			return res.status(newFolder.status).json(newFolder.data);
		}
		return res.status(500).json(newFolder.error);
	} catch (error) {
		return throwError('folderController-createFolder', 'couldnt create folder ' + error, 500, res);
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
		return throwError('folderController-renameFolder', 'couldnt rename folder ' + error, 500, res);
	}
}
