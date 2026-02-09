import { supabase } from '..';
//dont use supabase error | remove it than remove interfae
import { type SupabaseError } from '../interfaces/interface';

// all without data saved only datasets in database changes no storage attached yet
async function checkFolderExists(folderName: string) {
	const {
		data: folder,
		error,
		status
	} = await supabase.from('folder').select('name').eq('name', folderName).single();
	if (error) {
		throw Object.assign(new Error(error.message), { status }) as SupabaseError;
	}
	if (folder.name != folderName) {
		return { error: null, exists: false, statusCode: 200 };
	} else if (folder.name == folderName) {
		return { error: 'folder with this name already exists', exists: true, statusCode: 409 };
	} else {
		return { error: 'could not determine folder existence', exists: undefined, statusCode: 500 };
	}
}
/*
export async function getAllFoldersService() {
	try {
		const { data: folder, error, status } = await supabase.from('folder').select('*');

		if (error) {
			throw Object.assign(new Error(error.message), { status }) as SupabaseError;
		}
		return { data: folder, statusCode: status };
	} catch (error) {
		const statusCode = (error as SupabaseError).status || 500;
		return {
			statusCode: statusCode,
			error: 'couldnt get folders \n' + error
		};
	}
}
*/
export async function getFolderService(parentName: string) {
	try {
		let actualId;
		if (parentName !== null) {
			const {
				data: folderIdData,
				error: folderIdError,
				status: statusFolderId
			} = await supabase.from('folder').select('id').eq('name', parentName).single();
			if (folderIdError || !folderIdData) {
				console.error(folderIdError);
				return { error: 'couldnt find parent folder \n' + folderIdError, status: statusFolderId };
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
			return { error: 'couldnt get folders \n' + foldersError, status: statusFolders };
		}
		return { data: foldersData, status: statusFolders };
	} catch (error) {
		return {
			error: 'couldnt get folder \n' + error,
			status: 500
		};
	}
}

export async function createFolderSevice(name: string, parentId: number | null) {
	try {
		const folderExists = await checkFolderExists(name);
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
			error: 'couldnt create folder \n' + error
		};
	}
}

export async function deleteFolderService(folderId: Array<number>) {
	try {
		if (!folderId || folderId.length < 0 || folderId === null) {
			return {
				statusCode: 400,
				error: 'No folder IDs provided for deletion'
			};
		}

		const results: (number | boolean)[] = [];
		const anyDeleted: boolean[] = [];
		// 1. gets folder 2. test if exists 3. deletes folder 4. give result in array
		for (let i = 0; i < folderId.length; i++) {
			const currentId = folderId[i];
			if (currentId === undefined || currentId === null) {
				continue;
			}
			// check if correct
			const { data: folder, error: fetchError } = await supabase
				.from('folder')
				.select('folder_id')
				.eq('folder_id', currentId)
				.single();

			if (fetchError || !folder) {
				results.push(currentId, false);
				anyDeleted.push(false);
				continue;
			}
			const { error: deleteError } = await supabase
				.from('folder')
				.delete()
				.eq('folder_id', currentId);

			if (deleteError) {
				results.push(currentId, false);
				anyDeleted.push(false);
			} else {
				results.push(currentId, true);
				anyDeleted.push(true);
			}
		}
		// logic for which status code to return
		let delted: boolean | undefined = undefined;
		let notDeleted: boolean | undefined = undefined;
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
				message: 'Some folders were deleted, some were not.'
			};
		} else if (delted === true && notDeleted === undefined) {
			return { ids: results, statusCode: 200, message: 'All folders were deleted successfully.' };
		} else if (notDeleted === false && delted === undefined) {
			return { ids: results, statusCode: 404, message: 'No folders were deleted.' };
		}
		return {
			statusCode: 500,
			error: 'Unknown error occurred during folder deletion'
		};
	} catch (error) {
		const statusCode = (error as SupabaseError).status || 500;
		return {
			statusCode: statusCode,
			error: 'couldnt delete folders \n' + error
		};
	}
}

export async function renameFolderService(oldName: string, newName: string) {
	try {
		const folderExists = await checkFolderExists(newName);
		if (folderExists.exists) {
			return { error: folderExists.error, statusCode: folderExists.statusCode };
		} else if (!folderExists.exists) {
			// continue
		} else {
			return { error: folderExists.error, statusCode: folderExists.statusCode };
		}

		const { data, error, status } = await supabase
			.from('folder')
			.update({ name: newName })
			.eq('name', oldName)
			.select();
		if (error) {
			throw Object.assign(new Error(error.message), { status }) as SupabaseError;
		}
		if (!data || data.length === 0) {
			return {
				statusCode: 404,
				error: 'Folder not found/ FolderId invalid'
			};
		}
		const updatedFolder = data[0];
		// idk how to identify if the name was the same before or not so i just return the updated folder even if the name didnt change
		return { data: updatedFolder, statusCode: status };
	} catch (error) {
		const statusCode = (error as SupabaseError).status || 500;
		return {
			statusCode: statusCode,
			error: 'couldnt rename Folder \n' + error
		};
	}
}
