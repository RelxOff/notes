import { getFolderService } from './folderService';
import { getFileService } from './fileService';

// get all folders and files with the gatallfolders and getallfiles function
export async function getAllDataService(parentName: string) {
	try {
		const allFolders = await getFolderService(parentName);
		if (allFolders.error) {
			return { error: 'coudlnt get folders \n' + allFolders.error, status: allFolders.status };
		}

		const allFiles = await getFileService(parentName);
		if (allFiles.error) {
			return { error: 'couldnt get files \n' + allFiles.error, status: allFiles.status };
		}

		return { data: { folder: allFolders.data, files: allFiles.data }, status: 200 };
	} catch (error) {
		return {
			error: 'couldnt get data \n' + error,
			status: 500
		};
	}
}
