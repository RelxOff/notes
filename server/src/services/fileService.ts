import { type SupabaseError } from '../interfaces/interface';
import { getSupabase } from '..';

// get all files in a folder
export async function getFileService(parentFolder: string) {
	try {
		const supabase = getSupabase();
		const {
			data: folderData,
			error: folderError,
			status: statusCode
		} = await supabase.from('folder').select('folder_id').eq('name', parentFolder).single();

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
