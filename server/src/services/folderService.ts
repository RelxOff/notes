import { supabase } from '..';
//dont use supabase error | remove it than remove interface
import { type SupabaseError } from '../interfaces/interface';
import { getParentFolderId } from './fileService';

// all without data saved only datasets in database changes no storage attached yet
async function checkFolderExists(folderName: string, parentFolderId: string | null) {
	try {
		let query = supabase
			.from('folder')
			.select('*', { count: 'exact', head: true })
			.eq('name', folderName);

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
		return { exists: false, error: 'Error checking folder existence: ' + error, status: 500 };
	}
}
export async function getFolderService(parentId: string | null) {
	try {
		let query = supabase.from('folder').select('*');

		if (parentId === null) {
			query = query.is('parent_folder', null);
		} else {
			query = query.eq('parent_folder', parentId);
		}
		const { data: foldersData, error: foldersError, status: statusFolders } = await query;

		if (foldersError) {
			return { error: 'couldnt get folders: ' + foldersError, status: statusFolders };
		}
		return { data: foldersData, status: statusFolders };
	} catch (error) {
		return {
			error: 'couldnt get folder: ' + error,
			status: 500
		};
	}
}
export async function createFolderSevice(
	name: string,
	parentFolderName: string | null,
	date: string
) {
	try {
		if (parentFolderName === '/') parentFolderName = null;
		const parentFolderId = await getParentFolderId(parentFolderName);
		const folderExists = await checkFolderExists(name, parentFolderId.id);
		if (folderExists.exists || folderExists.error) {
			return {
				errorMessage: 'folder exist error',
				error: folderExists.error,
				status: folderExists.status
			};
		}
		const {
			data: newFolder,
			error,
			status
		} = await supabase
			.from('folder')
			.insert([{ name: name, created_at: date, parent_folder: parentFolderId.id }])
			.select();
		if (error) {
			return {
				errorMessage: 'couldnt create file in db',
				error: error.message,
				status: status
			};
		}
		return { data: newFolder, status: status };
	} catch (error) {
		const statusCode = (error as SupabaseError).status || 500;
		return {
			status: statusCode,
			error: 'couldnt create folder: ' + error
		};
	}
}

export async function renameFolderService(
	id: number,
	newName: string,
	parentFolderId: string | null
) {
	try {
		const folderExists = await checkFolderExists(newName, parentFolderId);
		if (folderExists.exists) {
			return { error: folderExists.error, status: folderExists.status };
		} else if (!folderExists.exists) {
			// continue
		} else {
			return { error: folderExists.error, status: folderExists.status };
		}
		// rename query
		const { data, error, status } = await supabase
			.from('folder')
			.update({ name: newName })
			.eq('id', id)
			.select();
		if (error) {
			return { error: error, status: status };
		}
		if (!data || data.length === 0) {
			return {
				status: 404,
				error: 'Folder not found/ FolderId invalid'
			};
		}
		const updatedFolder = data[0];
		return { data: updatedFolder, status: status };
	} catch (error) {
		return {
			status: 500,
			error: 'couldnt rename Folder: ' + error
		};
	}
}
