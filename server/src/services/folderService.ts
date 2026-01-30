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
