import { getSupabase } from '../index';
import { throwError } from '../middlewares/errorHandler';
import type { Response } from 'express';

export const getAllFolders = async (res: Response) => {
	try {
		const supabase = getSupabase();
		const { data: folder, error } = await supabase.from('folder').select('*');

		if (error) {
			throw new Error(error.message);
		}
		return folder;
	} catch (error) {
		return throwError('folderService', 'couldnt get folders \n' + error, 500, res);
	}
};

export const createFolderSevice = async (name: string, parentId: number | null, res: Response) => {
	try {
		console.log('createFolderService called');
		const supabase = getSupabase();
		const { data, error } = await supabase
			.from('folder')
			.insert([{ name, created_at: new Date(), parent_id: parentId }])
			.select();
		if (error) {
			throw new Error(error.message);
		}
		return data;
	} catch (error) {
		return throwError('folderService', 'couldnt create Folder \n' + error, 500, res);
	}
};

export default async function deleteFolderService(folderId: Array<number>, res: Response) {
	try {
		if (!folderId || folderId.length < 0 || folderId === null) {
			return throwError('folderService', 'No folder IDs provided for deletion', 400, res);
		}
		const supabase = getSupabase();
		const results: (number | boolean)[] = [];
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
				continue;
			}

			const { error: deleteError } = await supabase
				.from('folder')
				.delete()
				.eq('folder_id', currentId);

			results.push(currentId, !deleteError);
		}

		return {
			ids: results
		};
	} catch (error) {
		return throwError('folderService', 'couldnt delete Folder \n' + error, 500, res);
	}
}
