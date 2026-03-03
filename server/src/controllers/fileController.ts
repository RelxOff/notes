import type { Request, Response } from 'express';
import { throwError } from '../middlewares/errorHandler.js';
import {
	createFileService,
	renameFileService,
	//uploadFileService,
	uploadMultipleFilesService
} from '../services/fileService.js';

// need to find out what the parent folder is (in backend) less user input = more secure (check if possible to do in backend)

// todo update req format id is in path (parameter) name and type is payload (mimetype get based on name bc name always with .txt )
/*{ payload example dont forget parameter 
  name: "New name",
  type: "file"
}*/
// input ist name (with type extension(.txt), type, date and parent)
export async function createFile(req: Request, res: Response) {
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
		const nameWithExt = req.body.name;
		const parentFolder = req.body.parent;
		const date = req.body.date;
		const newFile = await createFileService(nameWithExt, parentFolder || null, date);
		// validate input
		if (newFile.error) {
			return throwError(
				'fileController-createFile',
				'couldnt create file!' + newFile.error,
				newFile.status,
				res
			);
		} else if (!newFile.error) {
			return res.status(newFile.status).json(newFile.data);
		}
		return res.status(500).json(newFile.error);
	} catch (error) {
		return throwError('fileController-createFile', 'couldnt create file ' + error, 500, res);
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
		return throwError('fileController-renameFile', 'couldnt rename file ' + error, 500, res);
	}
}
// todo update req format id in path (parameter) file(binary) and name are in payload
// example idk what this is and idk what is meant with this "If you want to upload multiple files simultaneously, they will be sent one file per request."
/*------WebKitFormBoundarylGvmmaWylhmBcS80
Content-Disposition: form-data; name="file"; filename="original-5033763-2.jpg"
Content-Type: image/jpeg
------WebKitFormBoundarylGvmmaWylhmBcS80*/
export async function uploadMultipleFiles(req: Request, res: Response) {
	try {
		let parentFolder = req.body.parentFolder;
		if (parentFolder === 'null' || parentFolder === 'undefined') {
			parentFolder = null;
		}
		// data from body is string when sent from frontend as form-data so convert it to json
		const files = req.files as Express.Multer.File[];
		if (!req.files || files.length === 0) {
			return throwError('fileController-uploadFile', 'No file uploaded', 400, res);
		}
		const uploadedFile = await uploadMultipleFilesService(files, parentFolder);
		console.log(uploadedFile.error);
		if (uploadedFile.error) {
			return throwError(
				'fileController-uploadFile',
				'couldnt upload file ' + uploadedFile.error,
				uploadedFile.status,
				res
			);
		}

		return res.status(uploadedFile.status).json({ message: 'File uploaded successfully!' });
	} catch (error) {
		return throwError('fileController-uploadFile', 'couldnt upload file ' + error, 500, res);
	}
}
