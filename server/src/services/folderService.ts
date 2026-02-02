import { getSupabase } from '../index';
import { throwError, type SupabaseError } from '../middlewares/errorHandler';
import type { Response } from 'express';

export const getAllFolders = async (res: Response) => {
	try {
		const supabase = getSupabase();
		const { data: folder, error, status } = await supabase.from('folder').select('*');

		if (error) {
			const err: SupabaseError = new Error(error.message);
			err.status = status;
			throw err;
		}
		return folder;
	} catch (error) {
		const statusCode = (error as SupabaseError).status || 500;
		return throwError('folderService', 'couldnt get folders \n' + error, statusCode, res);
	}
};
export const createFolderSevice = async (name: string, parentId: number | null, res: Response) => {
	try {
		console.log('createFolderService called');
		const supabase = getSupabase();
		const { data, error, status } = await supabase
			.from('folder')
			.insert([{ name, created_at: new Date(), parent_id: parentId }])
			.select();
		if (error) {
			const err: SupabaseError = new Error(error.message);
			err.status = status;
			throw err;
		}
		return data;
	} catch (error) {
		const statusCode = (error as SupabaseError).status || 500;
		return throwError('folderService', 'couldnt create Folder \n' + error, statusCode, res);
	}
};

export default async function deleteFolderService(folderId: Array<number>, res: Response) {
	try {
		if (!folderId || folderId.length < 0 || folderId === null) {
			return throwError('folderService', 'No folder IDs provided for deletion', 400, res);
		}
		const supabase = getSupabase();
		const results: (number | boolean)[] = [];
		const anyDeleted: boolean[] = [];
		// 1. gets folder 2. test if exists 3. deletes folder 4. give result in array
		for (let i = 0; i < folderId.length; i++) {
			const currentId = folderId[i];
			if (currentId === undefined || currentId === null) {
				continue;
			}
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

			results.push(currentId, !deleteError);
			anyDeleted.push(!deleteError);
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
		return throwError('folderService', 'unknown error occurred during folder deletion', 500, res);
	} catch (error) {
		return throwError('folderService', 'couldnt delete Folder \n' + error, 500, res);
	}
}
