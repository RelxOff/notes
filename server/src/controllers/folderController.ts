import { type Request, type Response } from 'express';
import {
	createFolderSevice,
	getFolderService,
	deleteFolderService,
	renameFolderService
} from '../services/folderService';
import { throwError } from '../middlewares/errorHandler.js';

// all without data saved only datasets in database changes no storage attached yet
export async function getFolders(req: Request, res: Response) {
	try {
		const parentFolderName = req.body.folderName;
		if (!parentFolderName) {
			return throwError('folderController-getFolders', 'parent folder name is required', 400, res);
		}

		const allFolders = await getFolderService(parentFolderName);
		if (allFolders.error) {
			throwError(
				'folderController-getFolders',
				'couldnt get folders!\n' + allFolders.error,
				allFolders.status,
				res
			);
		}
		return res.status(allFolders.status).json(allFolders.data);
	} catch (error) {
		return throwError('folderController-getFolders', 'couldnt get folders \n' + error, 500, res);
	}
}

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

export async function deleteFolder(req: Request, res: Response) {
	try {
		const folderIds: number[] = req.body.ids;
		if (!folderIds || !Array.isArray(folderIds) || folderIds.length === 0) {
			return throwError('folderController-deleteFolder', 'No folder IDs provided', 400, res);
		}
		const deletedFolder = await deleteFolderService(folderIds);
		if (deletedFolder.error) {
			return throwError(
				'folderController-deleteFolder',
				'Error deleting folders: ' + deletedFolder.error,
				deletedFolder.statusCode,
				res
			);
		}
		// could write which were delted which not
		return res.status(deletedFolder.statusCode).json({ message: deletedFolder.message });
	} catch (error) {
		return throwError(
			'folderController-deleteFolder',
			'couldnt delete folders \n' + error,
			500,
			res
		);
	}
}

export async function renameFolder(req: Request, res: Response) {
	try {
		//should change to oldName because frontend doesnt know folderId
		if (!req.body.folderId || !req.body.newName) {
			return throwError(
				'folderController-renameFolder',
				'old name and new name are required',
				400,
				res
			);
		}
		const serviceResult = await renameFolderService(req.body.oldName, req.body.newName);
		if (serviceResult.error) {
			return throwError(
				'folderController-renameFolder',
				'Error renaming folder: ' + serviceResult.error,
				serviceResult.statusCode,
				res
			);
		}
		return res.status(serviceResult.statusCode).json(serviceResult.data);
	} catch (error) {
		return throwError(
			'folderController-renameFolder',
			'couldnt rename folder \n' + error,
			500,
			res
		);
	}
}
