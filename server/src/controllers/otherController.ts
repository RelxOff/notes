import type { Request, Response } from 'express';
import { throwError } from '../middlewares/errorHandler.js';
import {
	getAllDataService,
	deleteAnyService,
	moveDataService,
	getStorageMetadataService
} from '../services/otherService.js';

export async function getAllData(req: Request, res: Response) {
	try {
		let parentFolderName = req.body.parentFolderName;
		if (parentFolderName == '') {
			parentFolderName = null;
		}
		const allData = await getAllDataService(parentFolderName);
		if (allData.error) {
			throwError(
				'otherController-getFiles',
				'couldnt get all data!' + allData.error,
				allData.status,
				res
			);
		}
		return res.status(allData.status).json(allData.data);
	} catch (error) {
		return throwError('otherController-getAllData', 'couldnt get data: ' + error, 500, res);
	}
}

export async function deleteAny(req: Request, res: Response) {
	try {
		const ids: string[] = req.body.ids;
		if (!ids || !Array.isArray(ids) || ids.length === 0) {
			return throwError('fileController-deleteFile', 'No file IDs provided', 400, res);
		}
		const deleteAnyResult = await deleteAnyService(ids);
		if (deleteAnyResult.error) {
			throwError(
				'otherController-deleteAny',
				'couldnt delete data: ' + deleteAnyResult.error,
				deleteAnyResult.status,
				res
			);
		}
		return res.status(deleteAnyResult.status).json(deleteAnyResult.data);
	} catch (error) {
		return throwError('otherController-deleteAny', 'couldnt delete data: ' + error, 500, res);
	}
}

export async function moveData(req: Request, res: Response) {
	try {
		const idsToMove: string[] = req.body.idsToMove;
		if (!idsToMove || !Array.isArray(idsToMove)) {
			return throwError('otherController-moveData', 'incorrect data in body', 400, res);
		}
		const moveResult = await moveDataService(
			req.body.oldParentFolderId,
			req.body.newParentFolderId,
			idsToMove
		);
		return res.status(moveResult.status).json(moveResult.data);
	} catch (error) {
		return throwError('otherController-moveData', 'couldnt move data:' + error, 500, res);
	}
}

export async function getStorageMetadata(req: Request, res: Response) {
	try {
		const result = await getStorageMetadataService();
		return res.status(result.status).json(result.data);
	} catch (error) {
		return throwError(
			'otherController-getStorageMetadata',
			'couldnt get storage metadata: ' + error,
			500,
			res
		);
	}
}

export async function getId(req: Request, res: Response) {
	console.log(req);
	const { id } = req.params;

	if (!id) {
		return res.status(400).json({ error: 'No ID provided in path' });
	}
	console.log('Gesuchte ID:', id);
	return res.status(200).json({ id: id });
}
