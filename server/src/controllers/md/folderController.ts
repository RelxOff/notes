import type { Request, Response } from 'express';
import { throwError } from '../../middlewares/errorHandler.js';
import { createFolderService, deleteFolderService } from '../../services/md/folderService.js';

export async function createFolder(req: Request, res: Response) {
	try {
		const name = req.body.name;
		const parentId = req.body.parentId;
		const data = await createFolderService(name, parentId);
		if (data.error) {
			return throwError(
				'md-folderController-createFolder',
				'couldnt create MD folder: ' + data.error,
				500,
				res
			);
		}
		return res.status(200).json(data);
	} catch (error) {
		return throwError(
			'md-folderController-createFolder',
			'couldnt create MD folder: ' + error,
			500,
			res
		);
	}
}
export async function deleteFolder(req: Request, res: Response) {
	try {
		const id = req.params.id as string;
		if (id.startsWith(':') || id === null) throw new Error('id null or wrong domain input format');
		const data = await deleteFolderService(id);
		if (!data.data && data.status === 200) {
			return res.status(200).json('no data deleted');
		} else if (data.error) {
			return throwError(
				'md-folderController-deleteFolder',
				'couldnt delete MD folder: ' + data.error,
				500,
				res
			);
		}
		return res.status(200).json(data);
	} catch (error) {
		return throwError(
			'md-folderController-deleteFolder',
			'couldnt delete MD folder: ' + error,
			500,
			res
		);
	}
}
