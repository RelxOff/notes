import { supabase } from '..';
//dont use supabase error | remove it than remove interfae
import { type SupabaseError } from '../interfaces/interface';
import crypto from 'crypto';
import mime from 'mime';

interface FileUploadData {
	id: string;
	name: string;
	folder_id: string | null;
	file_path: string;
	file_url: string;
}
interface FileStorageData {
	id: string;
	mimetype: string;
	buffer: Buffer;
}

// todo remove \n from error messages it only works in console not postman 🤯

async function checkFileExists(fileName: string, parentFolderId: string | null) {
	try {
		const { data: fileData, error: fileError } = await supabase
			.from('file')
			.select('name')
			.eq('name', fileName)
			.is('folder_id', parentFolderId)
			.maybeSingle();
		if (fileError) {
			return { error: fileError.message, exists: false, status: 500 };
		} else if (fileData) {
			return {
				exists: true,
				status: 409,
				error: 'File with this name already exists'
			};
		} else {
			return {
				exists: false,
				status: 200,
				error: null
			};
		}
	} catch (error) {
		return { exists: false, error: 'Error checking file existence: \n' + error, status: 500 };
	}
}

// get all files in a parent folder
// dont worry you need to give a folder name and then you receive all files in this folder with their data
export async function getFileService(parentName: string) {
	try {
		let actualId;
		if (parentName !== null) {
			const {
				data: folderIdData,
				error: folderIdError,
				status: statusFolderId
			} = await supabase.from('folder').select('id').eq('name', parentName).single();
			if (folderIdError || !folderIdData) {
				console.error('Ordner nicht gefunden');
				return {
					error: 'couldnt find parent folder \n' + folderIdError.message,
					status: statusFolderId
				};
			}

			actualId = folderIdData.id;
		} else {
			actualId = null;
		}
		let query = supabase.from('file').select('*');
		if (actualId === null) {
			query = query.is('folder_id', null);
		} else {
			query = query.eq('folder_id', actualId);
		}
		const { data: files, error: filesError, status: statusFiles } = await query;

		if (filesError) {
			return { error: 'couldnt get files \n' + filesError.message, status: statusFiles };
		}
		return { data: files, status: statusFiles };
	} catch (error) {
		return {
			error: 'couldnt get file \n' + error,
			status: 500
		};
	}
}

// create file not from upload instead from the + button in the web

export async function createFileService(
	fileNameWithType: string,
	parentFolder: string | null = null
) {
	try {
		const fileType = removeName(fileNameWithType);
		const fileName = removeLastExtension(fileNameWithType);

		if (!fileType || fileType === '' || fileName === '' || !fileName) {
			return {
				error: 'couldnt extract file name and type',
				status: 500
			};
		}
		const parentFolderId = await getParentFolderId(parentFolder);
		const fileExists = await checkFileExists(fileName, parentFolderId.id);
		if (fileExists.exists) {
			return { error: fileExists.error, status: fileExists.status };
		}

		const generatedFileId = crypto.randomUUID();

		const filePath = `FileStorage//${generatedFileId}`;
		const fileUrl = `place holder url.com/${generatedFileId}`; //supabase.storage.from('FileStorage').getPublicUrl(id).data.publicUrl; <-- supabase
		// todo | do i even need this what if i just create the entry and it will fail if parentfolderid isnt corret right?
		const { data: parentFolderData, error: fetchError } = await supabase
			.from('folder')
			.select('id')
			.eq('name', parentFolder)
			.single();

		if (fetchError || !parentFolderData) {
			return {
				error: 'Error finding parent folder for file upload: \n' + fetchError.message,
				status: 500
			};
		}
		const {
			data: fileData,
			error: fileError,
			status: statusFile
		} = await supabase
			.from('file')
			.insert([
				{
					id: generatedFileId,
					name: fileName,
					folder_id: parentFolderData.id,
					file_path: filePath,
					file_url: fileUrl,
					status: 'pending'
				}
			])
			.select();
		if (fileError) {
			return { error: 'couldnt create file in db \n' + fileError.message, status: statusFile };
		}
		// https://github.com/zakjan/node-mime
		// old is lookup but when done with lookup variable format ist weird
		const fileMimeType = mime.getType(fileType);
		const emptyBuffer = Buffer.alloc(0);
		if (!fileMimeType || !emptyBuffer) {
			return { error: 'file mime type or emptybuffer error', status: 500 };
		}
		const { data: storageData, error: storageError } = await supabase.storage
			.from('FileStorage')
			.upload(generatedFileId, emptyBuffer, {
				contentType: fileMimeType,
				upsert: false
			});
		if (storageError) {
			return {
				error: 'Error creating empty file in storage: \n' + storageError.message,
				status: 500
			};
		}

		const { error: errorUpdateFile } = await supabase
			.from('file')
			.update({ status: 'complete' })
			.eq('id', generatedFileId)
			.select();
		if (errorUpdateFile) {
			// this deletes the data set in db if storage upload is not ok
			try {
				const { error } = await supabase.from('file').delete().eq('status', 'pending');
				if (error) {
					return { error: 'Error cleaning up pending files: ' + error.message, status: 500 };
				}
			} catch (error) {
				return { error: 'Error cleaning up pending files: ' + error, status: 500 };
			}
			return { error: 'Error updating file metadata: \n' + errorUpdateFile.message, status: 500 };
		}

		console.log(storageData);
		return { data: { storage: storageData, file: fileData }, status: 200 };
	} catch (error) {
		return {
			error: 'couldnt create file \n' + error,
			status: 500
		};
	}
}

// need to check if still correct
async function createUploadedFileService(
	fileName: string[],
	parentFolderId: string | null,
	generatedFileId: string[],
	filePath: string[],
	fileUrl: string[]
) {
	try {
		// already checked if file exists
		/*
		const fileExists = await checkFileExists(fileName, parentFolderId);
		if (fileExists.exists) {
			return {
				error: fileExists.error,
				status: fileExists.status,
				message: 'File already exists'
			};
		}
		*/
		const {
			data: fileData,
			error: fileError,
			status: status
		} = await supabase
			.from('file')
			.insert([
				{
					id: generatedFileId,
					name: fileName,
					folder_id: parentFolderId,
					file_path: filePath,
					file_url: fileUrl,
					status: 'pending'
				}
			])
			.select();
		if (fileError) {
			return { error: 'couldnt create file in db \n' + fileError.message, status };
		}
		return { data: fileData, status: status };
	} catch (error) {
		return {
			error: 'couldnt create file \n' + error,
			status: 500
		};
	}
}

export async function deleteFileService(fileIds: Array<number>) {
	try {
		// does frontend know ids
		if (!fileIds || fileIds.length < 0 || fileIds === null) {
			return {
				status: 400,
				error: 'No  file IDs provided for deletion'
			};
		}

		const results: (number | boolean)[] = [];
		const anyDeleted: boolean[] = [];
		// 1. gets  file 2. test if exists 3. deletes  file 4. give result in array
		for (let i = 0; i < fileIds.length; i++) {
			const currentId = fileIds[i];
			// why not currentid replace with fileids[i] why doesnt it work
			if (currentId === undefined || currentId === null) {
				continue;
			}
			// check if correct
			const { data: file, error: fetchError } = await supabase
				.from('file')
				.select('file_id')
				.eq('file_id', currentId)
				.single();
			if (fetchError || !file || file === null || file === undefined) {
				results.push(currentId, false);
				anyDeleted.push(false);
				continue;
			}
			const { data: deleteData, error: deleteError } = await supabase
				.from('file')
				.delete()
				.eq('file_id', currentId)
				.single();
			console.log(deleteData);
			if (deleteError) {
				results.push(currentId, false);
				anyDeleted.push(false);
			} else {
				results.push(currentId, true);
				anyDeleted.push(true);
			}
		}
		// logic for which status code to return
		let delted: boolean | undefined;
		let notDeleted: boolean | undefined;
		for (let i = 0; i < anyDeleted.length; i++) {
			if (anyDeleted[i] === true) {
				delted = true;
			} else if (anyDeleted[i] === false) {
				notDeleted = false;
			}
		}
		if (delted === true && notDeleted === false) {
			return {
				ids: results,
				status: 207,
				message: 'Some  files were deleted, some were not.'
			};
		} else if (delted === true && notDeleted === undefined) {
			return { ids: results, status: 200, message: 'All  files were deleted successfully.' };
		} else if (notDeleted === false && delted === undefined) {
			return { ids: results, status: 404, message: 'No  files were deleted.' };
		}
		return {
			status: 500,
			error: 'Unknown error occurred during file deletion'
		};
	} catch (error) {
		const status = (error as SupabaseError).status || 500;
		return {
			error: 'couldnt delete files \n' + error,
			status: status
		};
	}
}

// path should change because file name changes but for now ok
// url doesnt change it is unique like id
//
export async function renameFileService(
	oldName: string,
	newName: string,
	parentFolderName: string | null
) {
	try {
		const parentFolderId = await getParentFolderId(parentFolderName);
		const fileExists = await checkFileExists(newName, parentFolderId.id);
		if (fileExists.exists) {
			return { error: fileExists.error, status: fileExists.status };
		} else if (!fileExists.exists) {
			// continue
		} else {
			return { error: fileExists.error, status: fileExists.status };
		}
		const { data, error, status } = await supabase
			.from('file')
			.update({ name: newName })
			.eq('name', oldName)
			.select();
		if (error) {
			throw Object.assign(new Error(error.message), { status }) as SupabaseError;
		}
		return { data: data, status: status };
	} catch (error) {
		const status = (error as SupabaseError).status || 500;
		return {
			error: 'couldnt rename file \n' + error,
			status: status
		};
	}
}

// todo update this so it can handle multiple files
// i dont know if this can handle more than 1 file in upload
// what if zip is uploaded?
// is in process of being update to handle multiple inputs
export async function uploadFileService(
	reqFile: Express.Multer.File,
	parentFolder: string | null = null
) {
	try {
		// get parent folder id from name
		const parentFolderId = await getParentFolderId(parentFolder);
		// create correct file name and type based on input
		// const fileType = mime.extension(reqFile.mimetype); <--- doesnt need because already in correct format the api detectes the mime type
		const generatedFileId: string[] = [crypto.randomUUID()];
		const fileNameWithoutExt = removeLastExtension(reqFile.originalname);
		// dont know if really needed trim
		// let newFileName = fileNameWithoutExt.trim();

		const oldFileName: string[] = [];
		oldFileName[0] = fileNameWithoutExt;
		const newName = await addCopyToName(oldFileName, parentFolderId.id);
		console.log(newName);
		// check if this if statement is needed
		/*
		if (!newName) {
			return { error: 'error in creating new Name (copy x)', status: 500 };
		}
		*/
		// creat url and path after database entry
		const filePath: string[] = [`FileStorage//${generatedFileId}`];
		const fileUrl: string[] = [`place holder url.com//${generatedFileId}`]; //supabase.storage.from('FileStorage').getPublicUrl(id).data.publicUrl; <-- supabase

		const createFileServiceResult = await createUploadedFileService(
			newName,
			parentFolderId.id,
			generatedFileId,
			filePath,
			fileUrl
		);
		if (
			!createFileServiceResult.data ||
			createFileServiceResult.data.length === 0 ||
			createFileServiceResult.error
		) {
			return {
				error: 'Error creating file entry in database: \n' + createFileServiceResult.error,
				status: 500
			};
		}
		// const fileId = createFileServiceResult.data[0].file_id;

		// upload to storage
		// upsert false = upload fail | upsert true = overwrite
		// todo put this in seperate function
		const { data, error } = await supabase.storage
			.from('FileStorage')
			.upload(generatedFileId, reqFile.buffer, {
				contentType: reqFile.mimetype,
				upsert: false
			});
		console.log(data);
		if (error) {
			return { error: 'Error uploading file to storage: \n' + error.message, status: 500 };
		}
		// example video/mp4 --> mp4
		// const fileType = mime.extension(reqFile.mimetype).toString();
		// const fileSize = reqFile.size;
		/*
		const { data: dataUpdateFile, error: errorUpdateFile } = await supabase
			.from('file')
			.update({ file_path: filePath, file_url: fileUrl, status: 'complete' })
			.eq('file_id', fileId)
			.select();
		if (errorUpdateFile) {
			return { error: 'Error updating file metadata: \n' + errorUpdateFile, status: 500 };
		}
		*/
		const { data: dataUpdateFile, error: errorUpdateFile } = await supabase
			.from('file')
			.update({ status: 'complete' })
			.eq('id', generatedFileId)
			.select();
		if (errorUpdateFile) {
			// this deletes the data set in db if storage upload is not ok
			try {
				const { error } = await supabase.from('file').delete().eq('status', 'pending');
				if (error) {
					return { error: 'Error cleaning up pending files: ' + error.message, status: 500 };
				}
			} catch (error) {
				return { error: 'Error cleaning up pending files: ' + error, status: 500 };
			}
			return { error: 'Error updating file metadata: \n' + errorUpdateFile.message, status: 500 };
		}

		return { data: dataUpdateFile, status: 200 };
	} catch (error) {
		return { error: 'Error uploading file: \n' + error, status: 500 };
	}
}

function removeLastExtension(text: string): string {
	const lastDotIndex = text.lastIndexOf('.');

	if (lastDotIndex === -1) {
		return text;
	}

	return text.substring(0, lastDotIndex);
}

function removeName(text: string): string {
	const lastDotIndex = text.lastIndexOf('.');

	// Falls kein Punkt gefunden wurde, geben wir einen leeren String zurück
	if (lastDotIndex === -1) {
		return '';
	}

	// Gibt den Teil ab dem Punkt bis zum Ende zurück (z.B. ".txt")
	return text.substring(lastDotIndex);
}

// create function for inserting url and path into already existing file entry

// create function which retrieves file size and type

// create function which checks for pending dataset and deletes them after a certain time period
// this function should have a pattern in which it repeats itself
// const { data } = await supabase.from('file').delete().eq('status', 'pending')
/*
async function cleanUpPendingFiles() {
	try {
		const { error } = await supabase.from('file').delete().eq('status', 'pending');
		if (error) {
			return { error: 'Error cleaning up pending files: ' + error.message, status: 500 };
		}
	} catch (error) {
		return { error: 'Error cleaning up pending files: ' + error, status: 500 };
	}
}
*/

async function getParentFolderId(parentFolderName: string | null) {
	try {
		if (parentFolderName === null || parentFolderName === undefined || parentFolderName == '') {
			return { id: null };
		}
		const { data: folderId, error: fetchError } = await supabase
			.from('folder')
			.select('id')
			.eq('name', parentFolderName)
			.maybeSingle();
		if (fetchError) {
			return {
				id: null,
				error: 'Error finding parent folder for file upload: \n' + fetchError.message,
				status: 500
			};
		}
		return { id: folderId ? folderId.id : null };
	} catch (error) {
		return { id: null, error: 'Error getting parent folder id: \n' + error, status: 500 };
	}
}

// todo upload of single and multiple files merge into 1 function
export async function uploadMultipleFilesService(
	files: Express.Multer.File[],
	parentFolder: string | null = null
) {
	try {
		// creat url and path after database entry
		// const filePath: string[] = [`FileStorage//${generatedFileId}`];
		// const fileUrl: string[] = [`place holder url.com//${generatedFileId}`]; //supabase.storage.from('FileStorage').getPublicUrl(id).data.publicUrl; <-- supabase
		const parentFolderId = await getParentFolderId(parentFolder);
		const generatedFileId: string[] = [];
		const fileNameWithoutExt: string[] = [];

		const filesToInsert: FileUploadData[] = [];

		for (const file of files) {
			generatedFileId.push(crypto.randomUUID());
			const nameWithout = removeLastExtension(file.originalname);
			fileNameWithoutExt.push(nameWithout);
		}
		const newNames = await addCopyToName(fileNameWithoutExt, parentFolderId.id);
		if ('error' in newNames) {
			return { error: 'error while generating new names with (copy x) ' + newNames.error };
		}
		for (let i = 0; i < files.length; i++) {
			const newFileEntry: FileUploadData = {
				id: generatedFileId[i] ?? '',
				name: newNames[i] ?? '',
				folder_id: parentFolder,
				file_path: `FileStorage//${generatedFileId[i]}`, //place holder
				file_url: `place holder url.com//${generatedFileId[i]}` //place holder
			};

			filesToInsert.push(newFileEntry);
		}

		const uploadedData = await createMultipleDataSets(filesToInsert); // return is data but data set have status pending
		console.log('name \n', uploadedData);
		const fileMimeTypes = files.map((file) => file.mimetype); // creates an array with all mimetypes
		const fileBuffers = files.map((file) => file.buffer); // creates an array with all buffers
		const filesToUpload: FileStorageData[] = [];

		for (let i = 0; i < filesToInsert.length; i++) {
			const currentBuffer = fileBuffers[i];
			if (!currentBuffer) {
				continue;
			}
			const uploadStorageData: FileStorageData = {
				id: generatedFileId[i] ?? '',
				mimetype: fileMimeTypes[i] ?? '',
				buffer: currentBuffer
			};
			filesToUpload.push(uploadStorageData);
		}
		const uploadedFilesToStorage = await uploadMultipleFilesToStorage(filesToUpload);
		console.log(uploadedFilesToStorage);
		// todo create function which checks one at a time if the data set is in db and if file is uploaded to storage correct --> then change status to complete
	} catch (error) {
		return { error: 'error upload multiple files \n' + error, status: 500 };
	}
	return { error: null, status: 200 };
}

async function addCopyToName(filenameWithoutExt: string[], parentFolderId: string) {
	const finalNames: string[] = [];
	for (let i = 0; i < filenameWithoutExt.length; i++) {
		let currentName = filenameWithoutExt[i];
		if (currentName) {
			let counter = 1;

			let check = await checkFileExists(currentName, parentFolderId);

			while (check.exists || finalNames.includes(currentName)) {
				currentName = `${filenameWithoutExt[i]} (copy ${counter})`;

				check = await checkFileExists(currentName, parentFolderId);
				counter++;
			}

			finalNames.push(currentName);
		} else {
			return { error: 'could create new file name error with (copy x)' };
		}
	}

	return finalNames;
}

async function createMultipleDataSets(fileData: FileUploadData[]) {
	try {
		const dataWithStatus = fileData.map((file) => ({
			...file, // copies the already existing object
			status: 'pending' // extends object with status type
		}));

		const {
			data: uploadFileData,
			error: uploadFileError,
			status: uploadFileStatus
		} = await supabase.from('file').insert(dataWithStatus).select(); // creates for each object a data set

		if (uploadFileError) {
			return {
				error: 'couldnt create data sets in database \n' + uploadFileError.message,
				uploadFileStatus
			};
		}
		return { data: uploadFileData, uploadFileStatus };
	} catch (error) {
		return {
			error: 'couldnt create data sets in database \n' + error,
			status: 500
		};
	}
}

async function uploadMultipleFilesToStorage(metadata: FileStorageData[]) {
	try {
		const uploadPromises = metadata.map(async (file) => {
			// load all to be uploaded files into one array
			const { data, error } = await supabase.storage
				.from('FileStorage')
				.upload(file.id, file.buffer, {
					contentType: file.mimetype,
					upsert: false
				});

			if (error) {
				return { success: false, error: `Upload failed for ${file.id}: ${error.message}` };
			}

			return data;
		});

		const results = await Promise.all(uploadPromises); // execute all the request at once so i can see if there is an error (thrown to catch) and no for loop

		return { success: true, data: results };
	} catch (error) {
		return {
			success: false,
			error: 'Mindestens ein Upload ist fehlgeschlagen: ' + error,
			status: 500
		};
	}
}

async function updateDataSetStatusToComplete() {
	// rewrite so it can handle multiple
	/*		const { data: dataUpdateFile, error: errorUpdateFile } = await supabase
			.from('file')
			.update({ status: 'complete' })
			.eq('id', generatedFileId)
			.select();
		if (errorUpdateFile) {
			// this deletes the data set in db if storage upload is not ok
			try {
				const { error } = await supabase.from('file').delete().eq('status', 'pending');
				if (error) {
					return { error: 'Error cleaning up pending files: ' + error.message, status: 500 };
				}
			} catch (error) {
				return { error: 'Error cleaning up pending files: ' + error, status: 500 };
			}
			return { error: 'Error updating file metadata: \n' + errorUpdateFile.message, status: 500 };
		}
	*/
}
