import type { Request, Response } from 'express';
import { throwError } from '../middlewares/errorHandler.js';
import {
	getFileService,
	createFileService,
	deleteFileService,
	renameFileService,
	uploadFileService,
	uploadMultipleFilesService
} from '../services/fileService.js';

// todo make function for getting file in base path c:/
// this beneath is only for files in folder and not for base path (--> c:/)
// all without data saved only datasets in database changes no storage attached yet
export async function getFiles(req: Request, res: Response) {
	try {
		if (!req.body.name) {
			return throwError('fileController-getFiles', 'parent folder name is required', 400, res);
		}
		const allFiles = await getFileService(req.body.name);
		if (allFiles.error) {
			throwError(
				'fileController-getFiles',
				'couldnt get files!\n' + allFiles.error,
				allFiles.status,
				res
			);
		}
		return res.status(allFiles.status).json(allFiles.data);
	} catch (error) {
		return throwError('fileController-getFiles', 'couldnt get files \n' + error, 500, res);
	}
}

// when file is given calculate file size and file type in backend
// need to find out what the parent folder is (in backend) less user input = more secure
export async function createFile(req: Request, res: Response) {
	try {
		if (!req.body.fileName || !req.body.parentFolder) {
			return throwError(
				'fileController-createFile',
				'file name and parent folder are required',
				400,
				res
			);
		}
		const newFile = await createFileService(req.body.fileName, req.body.parentFolder);
		if (newFile.error) {
			return throwError(
				'fileController-createFile',
				'couldnt create file!\n' + newFile.error,
				newFile.status,
				res
			);
		}
		return res.status(newFile.status).json(newFile.data);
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
				deletedFiles.status,
				res
			);
		}
		return res.status(deletedFiles.status).json({ message: deletedFiles.message });
	} catch (error) {
		return throwError('fileController-deleteFile', 'couldnt delete files \n' + error, 500, res);
	}
}

export async function renameFile(req: Request, res: Response) {
	try {
		// idk if fileId or oldName (but how would i in the frontend get the fileid)
		if (!req.body.oldName || !req.body.newName) {
			return throwError(
				'fileController-renameFile',
				'Old name and new name are required',
				400,
				res
			);
		}
		const renamedFile = await renameFileService(
			req.body.oldName,
			req.body.newName,
			req.body.parentFolderName
		);
		if (renamedFile.error) {
			return throwError(
				'fileController-renameFile',
				'Error renaming file: ' + renamedFile.error,
				renamedFile.status,
				res
			);
		}
		return res.status(renamedFile.status).json(renamedFile.data);
	} catch (error) {
		return throwError('fileController-renameFile', 'couldnt rename file \n' + error, 500, res);
	}
}

export async function uploadFile(req: Request, res: Response) {
	try {
		if (!req.file || !req.body.data) {
			return throwError('fileController-uploadFile', 'No file uploaded', 400, res);
		}
		// data from body is string when sent from frontend as form-data so convert it to json
		const metadata = typeof req.body.data === 'string' ? JSON.parse(req.body.data) : req.body.data;
		const uploadedFile = await uploadFileService(req.file, metadata.parentFolder);
		if (uploadedFile.error) {
			return throwError(
				'fileController-uploadFile',
				'couldnt upload file \n' + uploadedFile.error,
				uploadedFile.status,
				res
			);
		}
		return res.status(uploadedFile.status).json({ message: 'File uploaded successfully!' });
	} catch (error) {
		return throwError('fileController-uploadFile', 'couldnt upload file \n' + error, 500, res);
	}
}

// todo upload of single and multiple files merge into 1 function
export async function uploadMultipleFiles(req: Request, res: Response) {
	try {
		if (!req.files || !req.body.data) {
			return throwError('fileController-uploadFile', 'No file uploaded', 400, res);
		}
		// data from body is string when sent from frontend as form-data so convert it to json
		const files = req.files as Express.Multer.File[];
		const metadata = typeof req.body.data === 'string' ? JSON.parse(req.body.data) : req.body.data;
		const uploadedFile = await uploadMultipleFilesService(files, metadata.parentFolder);
		if (uploadedFile.error) {
			return throwError(
				'fileController-uploadFile',
				'couldnt upload file \n' + uploadedFile.error,
				uploadedFile.status,
				res
			);
		}
		return res.status(uploadedFile.status).json({ message: 'File uploaded successfully!' });
	} catch (error) {
		return throwError('fileController-uploadFile', 'couldnt upload file \n' + error, 500, res);
	}
}
