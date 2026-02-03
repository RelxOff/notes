import type { Request, Response } from 'express';
import { throwError } from '../middlewares/errorHandler.js';
import { getFileService } from '../services/fileService.js';

// todo make function for getting file in base path c:/
// this beneath is only for files in folder and not for base path (--> c:/)
export async function getFiles(req: Request, res: Response) {
	try {
		if (!req.body.name) {
			return throwError('fileController-getFiles', 'parent folder name is required', 400, res);
		}
		console.log(req.body.name);
		const allFiles = await getFileService(req.body.name);
		if (allFiles.error) {
			throwError(
				'fileController-getFiles',
				'couldnt get files!\n' + allFiles.error,
				allFiles.statusCode,
				res
			);
		}
		return res.status(allFiles.statusCode).json(allFiles.data);
	} catch (error) {
		return throwError('fileController-getFiles', 'couldnt get files \n' + error, 500, res);
	}
}
