import type { Request, Response } from 'express';
import { throwError } from '../middlewares/errorHandler.js';
import { getAllDataService } from '../services/otherService.js';

export async function getAllData(req: Request, res: Response) {
	try {
		let parentFolderName = req.body.parentFolderName;
		/*
		if (!parentFolderName) {
			throwError('otherController-getAllData', 'parent folder name is required', 400, res);
		} else */ if (parentFolderName == '') {
			parentFolderName = null;
		}
		const allData = await getAllDataService(parentFolderName);
		if (allData.error) {
			throwError(
				'otherController-getFiles',
				'couldnt get all data!\n' + allData.error,
				allData.status,
				res
			);
		}
		return res.status(allData.status).json(allData.data);
	} catch (error) {
		return throwError('otherController-getAllData', 'couldnt get data \n' + error, 500, res);
	}
}
