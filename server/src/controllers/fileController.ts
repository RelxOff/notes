import type { Request, Response } from 'express';
import { throwError } from '../middlewares/errorHandler.js';
import { getFileService, createFileService, deleteFileService } from '../services/fileService.js';

// todo make function for getting file in base path c:/
// this beneath is only for files in folder and not for base path (--> c:/)
export async function getFiles(req: Request, res: Response) {
	try {
		if (!req.body.name) {
			return throwError('fileController-getFiles', 'parent folder name is required', 400, res);
		}
		const allFiles = await getFileService(req.body.folderName);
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

// when file is given calculate file size and file type in backend
// need to find out what the parent folder is (in backend) less user input = more secure
export async function createFile(req: Request, res: Response) {
	try {
		if (!req.body.fileName || !req.body.fileType) {
			return throwError(
				'fileController-createFile',
				'file name and file type are required',
				400,
				res
			);
		}
		const newFile = await createFileService(req.body.fileName, req.body.fileType);
		if (newFile.error) {
			return throwError(
				'fileController-createFile',
				'couldnt create file!\n' + newFile.error,
				newFile.statusCode,
				res
			);
		}
		return res.status(newFile.statusCode).json(newFile.data);
	} catch (error) {
		return throwError('fileController-createFile', 'couldnt create file \n' + error, 500, res);
	}
}

export async function deleteFiles(req: Request, res: Response) {
	try {
		const fileIds: number[] = req.body.ids;
		if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) {
			return throwError('fileController-deleteFile', 'No file IDs provided', 400, res);
		}

		const deletedFiles = await deleteFileService(fileIds);
		if (deletedFiles.error) {
			return throwError(
				'fileController-deleteFile',
				'Error deleting files: ' + deletedFiles.error,
				deletedFiles.statusCode,
				res
			);
		}
		return res.status(deletedFiles.statusCode).json({ message: deletedFiles.message });
	} catch (error) {
		return throwError('fileController-deleteFile', 'couldnt delete files \n' + error, 500, res);
	}
}
