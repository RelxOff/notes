import { supabase } from '..';
//dont use supabase error | remove it than remove interface
import {
	type SupabaseError,
	type FileUploadData,
	type FileStorageData
} from '../interfaces/interface';
import crypto from 'crypto';
import mime from 'mime';

async function checkFileExists(
	fileName: string,
	parentFolderId: string | null,
	fileMimeType: string
) {
	try {
		let query = supabase
			.from('file')
			.select('*', { count: 'exact', head: true })
			.eq('name', fileName)
			.eq('mimetype', fileMimeType);

		// because of uuid could be null
		if (parentFolderId === null) {
			query = query.is('parent_folder', null);
		} else {
			query = query.eq('parent_folder', parentFolderId);
		}

		const { count, error } = await query;

		// count = 1 combination exists if not then not but if null then db request error

		if (error) {
			return { error: error.message, exists: false, status: 500 };
		} else if (count === null) {
			return { error: 'db request unsuccessful', exists: false, status: 500 };
		}

		if (count > 0) {
			return {
				exists: true,
				status: 409,
				error: null
			};
		}

		return {
			exists: false,
			status: 200,
			error: null
		};
	} catch (error) {
		return { exists: false, error: 'Error checking file existence: ' + error, status: 500 };
	}
}

export async function getFilesService(parentId: string | null) {
	try {
		let query = supabase.from('file').select('*');
		if (parentId === null) {
			query = query.is('parent_folder', null);
		} else {
			query = query.eq('parent_folder', parentId);
		}
		const { data: files, error: filesError, status: statusFiles } = await query;

		if (filesError) {
			return { error: 'couldnt get files ' + filesError.message, status: statusFiles };
		}
		return { data: files, status: statusFiles };
	} catch (error) {
		return {
			error: 'couldnt get file ' + error,
			status: 500
		};
	}
}

// this function is needed when the + button in frontend is used or maybe the multiple function could do the same
// todo fix problem with errorMessage item
export async function createFileService(
	nameWithExt: string,
	parentFolder: string | null,
	date: string
) {
	try {
		const fileName = removeLastExtension(nameWithExt);
		// https://github.com/zakjan/node-mime
		// old is lookup but when done with lookup variable format ist weird
		const fileMimeType = mime.getType(removeName(nameWithExt));
		if (fileMimeType === null)
			return { errorMessage: 'couldnt get mimetype', error: 'couldnt get mimetype', status: 500 };
		const generatedFileId = crypto.randomUUID();
		if (parentFolder === '/') parentFolder = null;
		const fileUrl = `place holder url.com/${generatedFileId}`; //supabase.storage.from('FileStorage').getPublicUrl(id).data.publicUrl; <-- supabase

		const parentFolderId = await getParentFolderId(parentFolder);
		const fileExists = await checkFileExists(fileName, parentFolderId.id, fileMimeType);
		if (fileExists.exists || fileExists.error) {
			return {
				errorMessage: 'file exist error',
				error: fileExists.error,
				status: fileExists.status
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
					parent_folder: parentFolderId.id,
					file_url: fileUrl,
					mimetype: fileMimeType,
					size: 0,
					created_at: date,
					status: 'pending'
				}
			])
			.select();

		if (fileError) {
			return {
				errorMessage: 'couldnt create file in db',
				error: fileError.message,
				status: statusFile
			};
		}

		const emptyBuffer = Buffer.alloc(0);
		if (!fileMimeType || !emptyBuffer) {
			return { errorMessage: 'file mime type or emptybuffer error', status: 500 };
		}
		// upsert (false) gives back error if file already exists
		const { data: storageData, error: storageError } = await supabase.storage
			.from('FileStorage')
			.upload(generatedFileId, emptyBuffer, {
				contentType: fileMimeType,
				upsert: false
			});
		if (storageError) {
			return {
				errorMessage: 'Error creating empty file in storage',
				error: storageError.message,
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
					return {
						errorMessage: 'Error cleaning up pending files',
						error: error.message,
						status: 500
					};
				}
			} catch (error) {
				return { errorMessage: 'Error cleaning up pending files', error: error, status: 500 };
			}
			return {
				errorMessage: 'Error updating file metadata',
				error: errorUpdateFile.message,
				status: 500
			};
		}

		/* maybe update (add) response format to inculde this
		{
	  	result:
	  		{
	    		id:"/New name",
	    		name:"New name"
	  		}
		}*/
		return { data: { storage: storageData, file: fileData }, status: 200 };
	} catch (error) {
		return {
			error: 'couldnt create file ' + error,
			status: 500
		};
	}
}

// path should change because file name changes but for now ok
// url doesnt change it is unique like id
export async function renameFileService(
	oldName: string,
	newName: string,
	parentFolderName: string | null
) {
	try {
		const parentFolderId = await getParentFolderId(parentFolderName);
		// https://github.com/zakjan/node-mime
		// old is lookup but when done with lookup variable format ist weird
		const fileMimeType = mime.getType(removeName(oldName));
		if (fileMimeType === null)
			return { errorMessage: 'couldnt get mimetype', error: 'couldnt get mimetype', status: 500 };
		const fileExists = await checkFileExists(newName, parentFolderId.id, fileMimeType);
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
			error: 'couldnt rename file ' + error,
			status: status
		};
	}
}

export function removeLastExtension(text: string): string {
	const lastDotIndex = text.lastIndexOf('.');

	if (lastDotIndex === -1) {
		return text;
	}

	return text.substring(0, lastDotIndex);
}

function removeName(text: string): string {
	const lastDotIndex = text.lastIndexOf('.');

	if (lastDotIndex === -1) {
		return '';
	}

	return text.substring(lastDotIndex);
}

// todo create function for inserting url and path into already existing file entry

// todo create function which retrieves file size and type

// create function which checks for pending dataset and deletes them after a certain time period
// this function should have a pattern in which it repeats itself
// const { data } = await supabase.from('file').delete().eq('status', 'pending')
/* async function cleanUpPendingFiles() {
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

export async function getParentFolderId(parentFolderName: string | null) {
	try {
		if (parentFolderName === null || parentFolderName === undefined) {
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
				error: 'Error finding parent folder for file upload: ' + fetchError.message,
				status: 500
			};
		}
		return { id: folderId ? folderId.id : null };
	} catch (error) {
		return { id: null, error: 'Error getting parent folder id: ' + error, status: 500 };
	}
}

// todo update so folders can be uploaded (--> svar doesnt let you selevt folders to be uploaded
// todo upadte response format
/*{
    "id": "/original-5033763-2.jpg", // create own id and / is for file path
    "name": "original-5033763-2.jpg"
}*/
// todo add mimetype and size in db (to db insert)

export async function uploadMultipleFilesService(
	files: Express.Multer.File[],
	parentFolder: string | null = null
) {
	try {
		if (!files || files.length === 0) {
			return { error: 'no file to upload', status: 400 };
		}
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
			return {
				error: 'error while generating new names with (copy x) ' + newNames.error,
				status: 500
			};
		}
		for (let i = 0; i < files.length; i++) {
			const newFileEntry: FileUploadData = {
				id: generatedFileId[i] ?? '',
				name: newNames[i] ?? '',
				parent_folder: parentFolder,
				file_path: `FileStorage//${generatedFileId[i]}`, //place holder
				file_url: `place holder url.com//${generatedFileId[i]}` //place holder
			};

			filesToInsert.push(newFileEntry);
		}

		const uploadedData = await createMultipleDataSets(filesToInsert); // return is data but data sets have status pending
		if (uploadedData.error) {
			return {
				error: 'couldnt create data sets in db: ' + uploadedData.error,
				status: uploadedData.status
			};
		}
		console.log('name ', uploadedData);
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
		if (uploadedFilesToStorage.error || uploadedFilesToStorage.success === false) {
			return {
				error: 'couldnt upload files to storage: ' + uploadedFilesToStorage.error,
				status: uploadedFilesToStorage.status
			};
		}

		const filesId = filesToUpload.map((files) => files.id); // gets ids from object array and puts it in one string array
		const statusChangeResult = await updateDataSetStatusToComplete(filesId);
		if (statusChangeResult.error) {
			return {
				error: 'couldnt change status to complete ' + statusChangeResult.error,
				status: 500
			};
		}
		return { status: 200 };
	} catch (error) {
		return { error: 'error upload multiple files ' + error, status: 500 };
	}
}

async function addCopyToName(filenameWithoutExt: string[], parentFolderId: string) {
	const finalNames: string[] = [];
	for (let i = 0; i < filenameWithoutExt.length; i++) {
		let currentName = filenameWithoutExt[i];
		if (currentName) {
			let counter = 1;
			// https://github.com/zakjan/node-mime
			// old is lookup but when done with lookup variable format ist weird
			const fileMimeType = mime.getType(removeName(currentName));
			if (fileMimeType === null)
				return { errorMessage: 'couldnt get mimetype', error: 'couldnt get mimetype', status: 500 };
			let check = await checkFileExists(currentName, parentFolderId, fileMimeType);

			while (check.exists || finalNames.includes(currentName)) {
				currentName = `${filenameWithoutExt[i]} (copy ${counter})`;

				check = await checkFileExists(currentName, parentFolderId, fileMimeType);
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
				error: 'couldnt create data sets in database ' + uploadFileError.message,
				status: uploadFileStatus
			};
		}
		return { data: uploadFileData, status: uploadFileStatus };
	} catch (error) {
		return {
			error: 'couldnt create data sets in database ' + error,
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
				return {
					success: false,
					error: `Upload failed for ${file.id}: ${error.message}`,
					status: 500
				};
			}

			return data;
		});

		const results = await Promise.all(uploadPromises); // execute all the request at once so i can see if there is an error (thrown to catch) and no for loop

		return { success: true, data: results, status: 200 };
	} catch (error) {
		return {
			success: false,
			error: 'Mindestens ein Upload ist fehlgeschlagen: ' + error,
			status: 500
		};
	}
}

async function updateDataSetStatusToComplete(filesId: string[]) {
	// rewrite so it can handle multiple
	const { data: dataUpdateFile, error: errorUpdateFile } = await supabase
		.from('file')
		.update({ status: 'complete' })
		.in('id', filesId)
		.select();
	console.log(dataUpdateFile);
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
		return { error: 'Error updating file metadata: ' + errorUpdateFile.message, status: 500 };
	}
	return { error: null, status: 200 };
}

// todo i need a function which repetitively checks for pending or failed
