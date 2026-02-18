import { supabase } from '..';
//dont use supabase error | remove it than remove interface
import { type SupabaseError } from '../interfaces/interface';

// all without data saved only datasets in database changes no storage attached yet
async function checkFolderExists(folderName: string, parentId: string | null) {
	const {
		data: folder,
		error,
		status
	} = await supabase
		.from('folder')
		.select('name')
		.eq('parent_folder', parentId)
		.eq('name', folderName)
		.maybeSingle();
	if (error) {
		return { error: error, statusCode: status };
	}
	if (!folder) {
		return {
			error: null,
			exists: false,
			statusCode: 200
		};
	}

	return {
		error: 'A folder with this name already exists in this directory',
		exists: true,
		statusCode: 409
	};
}
export async function getFolderService(parentName: string) {
	try {
		let actualId;
		if (parentName !== null) {
			const {
				data: folderIdData,
				error: folderIdError,
				status: statusFolderId
			} = await supabase.from('folder').select('id').eq('name', parentName).single();
			if (folderIdError) {
				console.log(folderIdError);
				return { error: 'couldnt find parent folder: ' + folderIdError, status: statusFolderId };
			}

			actualId = folderIdData.id;
		} else {
			actualId = null;
		}
		let query = supabase.from('folder').select('*');

		if (actualId === null) {
			query = query.is('parent_folder', null);
		} else {
			query = query.eq('parent_folder', actualId);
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
export async function createFolderSevice(name: string, parentId: string | null) {
	try {
		const folderExists = await checkFolderExists(name, parentId);
		if (folderExists.exists) {
			console.log('Folder already exists');
			return {
				error: folderExists.error,
				statusCode: folderExists.statusCode,
				message: 'Folder already exists'
			};
		} else if (!folderExists.exists) {
			// continue
		} else {
			return { error: folderExists.error, statusCode: folderExists.statusCode };
		}

		const {
			data: newFolder,
			error,
			status
		} = await supabase
			.from('folder')
			.insert([{ name, created_at: new Date(), parent_id: parentId }])
			.select();
		if (error) {
			throw Object.assign(new Error(error.message), { status }) as SupabaseError;
		}
		return { data: newFolder, statusCode: status };
	} catch (error) {
		const statusCode = (error as SupabaseError).status || 500;
		return {
			statusCode: statusCode,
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
			return { error: folderExists.error, status: folderExists.statusCode };
		} else if (!folderExists.exists) {
			// continue
		} else {
			return { error: folderExists.error, status: folderExists.statusCode };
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
