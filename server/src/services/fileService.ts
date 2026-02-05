import { type SupabaseError } from '../interfaces/interface';
import { supabase } from '..';
import Sqids from 'sqids';
import mime from 'mime-types';

// all without data saved only datasets in database changes no storage attached yet
async function checkFileExists(fileName: string) {
	const { data: fileData, error: fileError } = await supabase
		.from('file')
		.select('name , file_type')
		.eq('name', fileName)
		.single();
	// problem it gives back error when error but also when file doesnt exist
	if (fileError || !fileData || fileData == null || fileData == undefined) {
		return { error: fileError, exists: false, status: 200 };
	} else if (fileData.name == fileName && fileData.file_type != fileData.file_type) {
		return { error: null, exists: false, status: 200 };
	} else {
		return { error: 'file with this name already exists', exists: true, status: 409 };
	}
}

// get all files in a parent folder
// dont worry you need to give a folder name and then you receive all files in this folder with their data
export async function getFileService(folderName: string) {
	try {
		const {
			data: folderData,
			error: folderError,
			status: statusCode
		} = await supabase.from('folder').select('folder_id').eq('name', folderName).single();
		console.log(folderName);
		console.log(folderData);
		if (folderError || !folderData) {
			console.error('Ordner nicht gefunden');
			return { error: 'couldnt find parent folder \n' + folderError, statusCode };
		}

		const actualId = folderData.folder_id;

		const {
			data: files,
			error: filesError,
			status
		} = await supabase.from('file').select('*').eq('folder_id', actualId);

		if (filesError) {
			throw Object.assign(new Error(filesError.message), { status }) as SupabaseError;
		}
		return { data: files, statusCode: status };
	} catch (error) {
		return {
			error: 'couldnt get file \n' + error,
			statusCode: 500
		};
	}
}

// need to check if still correct
export async function createFileService(fileName: string, parentFolderId: number | null = null) {
	try {
		const fileExists = await checkFileExists(fileName);
		if (fileExists.exists) {
			return {
				error: fileExists.error,
				statusCode: fileExists.status,
				message: 'File already exists'
			};
		}
		/*
		const Id = 31; // todo get parent folder id from data not user input
		const path = 'C:/Notes/23423123423';
		const url = 'test.com/notes23424324234';
		const size = 1024;
		*/
		const {
			data: fileData,
			error: fileError,
			status: statusCode
		} = await supabase
			.from('file')
			.insert([
				{
					folder_id: parentFolderId,
					name: fileName
				}
			])
			.select();
		if (fileError) {
			return { error: 'couldnt find parent folder \n' + fileError, statusCode };
		}
		return { data: fileData, statusCode: statusCode };
	} catch (error) {
		return {
			error: 'couldnt create file \n' + error,
			statusCode: 500
		};
	}
}

export async function deleteFileService(fileIds: Array<number>) {
	try {
		// doesn frontend know ids
		if (!fileIds || fileIds.length < 0 || fileIds === null) {
			return {
				statusCode: 400,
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
				statusCode: 207,
				message: 'Some  files were deleted, some were not.'
			};
		} else if (delted === true && notDeleted === undefined) {
			return { ids: results, statusCode: 200, message: 'All  files were deleted successfully.' };
		} else if (notDeleted === false && delted === undefined) {
			return { ids: results, statusCode: 404, message: 'No  files were deleted.' };
		}
		return {
			statusCode: 500,
			error: 'Unknown error occurred during file deletion'
		};
	} catch (error) {
		const statusCode = (error as SupabaseError).status || 500;
		return {
			error: 'couldnt delete files \n' + error,
			statusCode: statusCode
		};
	}
}

// path should change because file name changes but for now ok
// url doesnt change it is unique like id
//
export async function renameFileService(oldName: string, newName: string) {
	try {
		const fileExists = await checkFileExists(newName);
		if (fileExists.exists) {
			return { error: fileExists.error, statusCode: fileExists.status };
		} else if (!fileExists.exists) {
			// continue
		} else {
			return { error: fileExists.error, statusCode: fileExists.status };
		}
		const { data, error, status } = await supabase
			.from('file')
			.update({ name: newName })
			.eq('name', oldName)
			.select();
		if (error) {
			throw Object.assign(new Error(error.message), { status }) as SupabaseError;
		}
		return { data: data, statusCode: status };
	} catch (error) {
		const statusCode = (error as SupabaseError).status || 500;
		return {
			error: 'couldnt rename file \n' + error,
			statusCode: statusCode
		};
	}
}

// needs to delete every entry if the uploads fail
export async function uploadFileService(reqFile: Express.Multer.File, parentFolder: string) {
	try {
		// todo create database entry
		//const filePath = `${parentFolder}/${reqFile.originalname}`;
		// get parent folder id from name
		const { data: file, error: fetchError } = await supabase
			.from('folder')
			.select('folder_id')
			.eq('name', parentFolder)
			.single();
		console.log(file);
		if (fetchError || !file) {
			return {
				error: 'Error finding parent folder for file upload: \n' + fetchError,
				statusCode: 500
			};
		}
		// create correct file name and type based on input
		// const fileType = mime.extension(reqFile.mimetype);
		const fileNameWithoutExt = removeLastExtension(reqFile.originalname);
		const createFileServiceResult = await createFileService(fileNameWithoutExt, file.folder_id);

		// creat url and path after database entry
		if (
			!createFileServiceResult.data ||
			createFileServiceResult.data.length === 0 ||
			createFileServiceResult.error
		) {
			return {
				error: 'Error creating file entry in database: \n' + createFileServiceResult.error,
				statusCode: 500
			};
		}
		const fileId = createFileServiceResult.data[0].file_id;

		// create filename based on created id by the database with sqids
		const sqids = new Sqids({
			minLength: 32
		});
		const id = sqids.encode([fileId]);
		console.log('Generated Sqid ID:', id);
		const { data, error } = await supabase.storage.from('FileStorage').upload(id, reqFile.buffer, {
			contentType: reqFile.mimetype,
			upsert: false
		});
		console.log(data);
		if (error) {
			return { error: 'Error uploading file to storage: \n' + error.message, statusCode: 500 };
		}
		const filePath = `FileStorage/${id}`;
		const fileType = mime.extension(reqFile.mimetype).toString();
		const fileUrl = 'place holder url'; //supabase.storage.from('FileStorage').getPublicUrl(id).data.publicUrl;
		const fileSize = reqFile.size;
		const { data: dataUpdateFile, error: errorUpdateFile } = await supabase
			.from('file')
			.update({ file_path: filePath, file_url: fileUrl, size_bytes: fileSize, file_type: fileType })
			.eq('file_id', fileId)
			.select();
		if (errorUpdateFile) {
			return { error: 'Error updating file metadata: \n' + errorUpdateFile, statusCode: 500 };
		}
		return { data: dataUpdateFile, statusCode: 200 };
	} catch (error) {
		return { error: 'Error uploading file: \n' + error, statusCode: 500 };
	}
}

function removeLastExtension(text: string): string {
	const lastDotIndex = text.lastIndexOf('.');

	if (lastDotIndex === -1) {
		return text;
	}

	return text.substring(0, lastDotIndex);
}

// create function for inserting url and path into already existing file entry

// create function which retrieves file size and type
