import type { Request, Response } from 'express';
import { throwError } from '../../middlewares/errorHandler.js';
import { createFolderService } from '../../services/md/folderService.js';

export async function createMDFolder(req: Request, res: Response) {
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
