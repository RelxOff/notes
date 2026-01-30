import { getSupabase } from '../index';
import { throwError } from '../middlewares/errorHandler';

export const getAllFolders = async () => {
	const supabase = getSupabase();
	const { data: folder, error } = await supabase.from('folder').select('*');

	if (error) {
		throwError('folderService', 'couldnt get folders \n' + error, 500);
	}

	return folder;
};

export const createFolderSevice = async (name: string, parentId: number | null) => {
	try {
		console.log('createFolderService called');
		const supabase = getSupabase();
		const { data, error } = await supabase
			.from('folder')
			.insert([{ name, created_at: new Date(), parent_id: parentId }])
			.select();
		if (error) {
			throwError('folderService', 'coudlnt create Folder \n' + error, 500);
		}
		return data;
	} catch (error) {
		throwError('folderService', 'coudlnt create Folder \n' + error, 500);
	}
};

export default async function deleteFolderService(folderId: Array<number>) {
	try {
		if (!folderId || folderId.length < 0 || folderId === null) {
			throwError('folderService', 'No folder IDs provided for deletion', 400);
			return;
		}
		const supabase = getSupabase();
		for (let i = 0; i < folderId.length; i++) {
			console.log('Block statement execution no.' + i);
			await supabase.from('folder').delete().eq('id', folderId[i]);
		}

		return;
	} catch (error) {
		throwError('folderService', 'couldnt delete Folder \n' + error, 500);
		//return res.status(500).json({ error: (error as Error).message });
		return;
	}
}
