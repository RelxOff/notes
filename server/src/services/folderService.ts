import { getSupabase } from '../index';
import { throwError } from '../middlewares/errorHandler';

export const getAllFolders = async () => {
	const supabase = getSupabase();
	const { data: folder, error } = await supabase.from('folder').select('*');

	if (error) {
		console.error('folderService Error:', error);
	}

	return folder;
};

export const createFolder = async (name: string, parentId: number | null) => {
	try {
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
/*
export const createFolder = async (_req: Request, res: Response) => {
	const supabase = getSupabase();
	const { data, error } = await supabase.from('folder').insert([{ folder_id: null, name, created_at: new Date(), parent_id: null }]);
};
*/
