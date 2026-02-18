import { getFolderService } from './folderService';
import { getFilesService } from './fileService';
import { supabase } from '..';
import { type DeleteResult, type StorageMetrics } from '../interfaces/interface';

// get all folders and files with the gatallfolders and getallfiles function
export async function getAllDataService(parentName: string) {
	try {
		const allFolders = await getFolderService(parentName);
		if (allFolders.error) {
			return { error: 'coudlnt get folders \n' + allFolders.error, status: allFolders.status };
		}

		const allFiles = await getFilesService(parentName);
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

// todo first check how many should be deleted then either delete only one file or one folder ...
// todo if only one folder is deleted you dont need to check children because CASCADE --> check if all is needed because of CASCADE
// maybe update it so you get name not id and then get id from db request via name
export async function deleteAnyService(ids: string[]) {
	try {
		if (!ids || ids.length < 0 || ids === null) {
			return {
				status: 400,
				error: 'No IDs provided for deletion'
			};
		}
		const results: DeleteResult[] = [];
		const [filesQuery, foldersQuery] = await Promise.all([
			supabase.from('file').select('id').in('id', ids),
			supabase.from('folder').select('id').in('id', ids)
		]);

		const foundFileIds = filesQuery.data?.map((f) => f.id) || [];
		const foundFolderIds = foldersQuery.data?.map((f) => f.id) || [];

		const identifiedResults = ids.map((id) => {
			if (foundFileIds.includes(id)) {
				return { id, type: 'file' as const };
			}
			if (foundFolderIds.includes(id)) {
				return { id, type: 'folder' as const };
			}
			return { id, type: 'unknown' as const };
		});
		const fileIds = identifiedResults.filter((item) => item.type === 'file').map((item) => item.id);

		const folderIds = identifiedResults
			.filter((item) => item.type === 'folder')
			.map((item) => item.id);

		const unknownIds = identifiedResults
			.filter((item) => item.type === 'unknown')
			.map((item) => item.id);
		console.log('lol', identifiedResults);
		for (const id of unknownIds) {
			results.push({ id: id, error: 'id doesnt exist', deleted: false });
		}

		//const fileDeleteResult = await deleteFiles(fileIds);
		//const folderDeleteResult = await deleteFolders(folderIds);
		const test = await getFullTree(folderIds);
		const { allFileIds, allFolderIds } = test;
		if (test.error || !allFileIds || !allFolderIds) {
			return { error: 'error getting full tree' + test.error, status: 500 };
		}
		const cleanFolderIds = allFolderIds.filter((id) => !allFileIds.includes(id));
		const fileDeleteResult = await deleteFiles(fileIds); // only needs to delete files in root folder (root = folder which is given)
		const folderDeleteResult = await deleteFolders(cleanFolderIds); // deletes all other files because of CASCADE
		if (fileDeleteResult.error || folderDeleteResult.error) {
			return {
				// idk if i should return data
				data: {
					deletedFilesDB: fileDeleteResult.data?.database,
					deletedFilesStorage: fileDeleteResult.data?.storage,
					deletedFoldersDB: folderDeleteResult.data,
					unkown: unknownIds
				},
				error:
					'error with deleting folders and/ or files! ' +
					fileDeleteResult.error +
					folderDeleteResult.error,
				status: 500
			};
		}
		return {
			data: {
				deletedFilesDB: fileDeleteResult.data?.database,
				deletedFilesStorage: fileDeleteResult.data?.storage,
				deletedFoldersDB: folderDeleteResult.data,
				unkown: unknownIds
			},
			error: null,
			status: 200
		};
	} catch (error) {
		return {
			error: 'couldnt delete data' + error,
			status: 500
		};
	}
}

async function deleteFiles(ids: string[]) {
	try {
		const db = await deleteFilesData(ids);
		if (db.error) {
			return { error: 'couldnt delete files in database' + db.error, status: db.status };
		}
		const storage = await deleteFilesStorage(ids);
		if (storage.error) {
			return {
				data: { database: db.data, storage: storage.data },
				error: 'couldnt delete files in storage' + storage.error,
				status: storage.status
			};
		}

		return {
			data: { database: db.data, storage: storage.data },
			status: { dbStatus: db.status, storageStatus: storage.status }
		};
	} catch (error) {
		return {
			error: 'deleteFiles - couldnt delete files' + error,
			status: 500
		};
	}
}

async function deleteFilesData(ids: string[]) {
	try {
		const { data, error } = await supabase.from('file').delete().in('id', ids);

		if (error) {
			return { error: error.message, status: 500 };
		}
		return { data, status: 200 };
	} catch (error) {
		return {
			error: 'deleteFilesData - couldnt delete files' + error,
			status: 500
		};
	}
}

async function deleteFilesStorage(ids: string[]) {
	try {
		const { data, error } = await supabase.storage.from('FileStorage').remove(ids);

		if (error) {
			return { data: null, error: error.message, status: 500 };
		}
		return { data, status: 200 };
	} catch (error) {
		return {
			error: 'deleteFilesStorage - couldnt delete files' + error,
			status: 500
		};
	}
}

async function deleteFolders(ids: string[]) {
	try {
		const db = await deleteFoldersData(ids);
		if (db.error) {
			return { error: 'couldnt delete folders in database' + db.error, status: db.status };
		}
		return { data: db.data, status: db.status };
	} catch (error) {
		return {
			error: 'deleteFolders - couldnt delete folders' + error,
			status: 500
		};
	}
}
async function deleteFoldersData(ids: string[]) {
	try {
		const { data, error } = await supabase.from('folder').delete().in('id', ids);

		if (error) {
			return { error: error.message, status: 500 };
		}

		return { data, status: 200 };
	} catch (error) {
		return {
			error: 'deleteFoldersData | couldnt delete folders' + error,
			status: 500
		};
	}
}

async function getFullTree(initialFolderIds: string[]) {
	try {
		const allFileIds: string[] = [];
		const allFolderIds: string[] = [...initialFolderIds];
		let foldersToScan = [...initialFolderIds];
		// gets every child object
		while (foldersToScan.length > 0) {
			const [files, subFolders] = await Promise.all([
				supabase.from('file').select('id').in('parent_folder', foldersToScan),
				supabase.from('folder').select('id').in('parent_folder', foldersToScan)
			]);

			if (files.data) {
				allFileIds.push(...files.data.map((f) => f.id));
			}

			if (subFolders.data && subFolders.data.length > 0) {
				const nextLevelIds = subFolders.data.map((sf) => sf.id);
				allFolderIds.push(...nextLevelIds);
				foldersToScan = nextLevelIds;
			} else {
				foldersToScan = [];
			}
		}

		return { allFileIds, allFolderIds };
	} catch (error) {
		return { error: 'something went wrong while getting full tree' + error, status: 500 };
	}
}

export async function moveDataService(
	oldParentFolderId: string,
	newParentFolderId: string,
	idsToMove: string[]
) {
	try {
		console.log(oldParentFolderId, newParentFolderId);
		if (oldParentFolderId === newParentFolderId) {
			return { data: [], message: 'Source and destination are the same', status: 200 };
		}
		const test = await getFullTree(idsToMove);
		const { allFileIds, allFolderIds } = test;
		if (test.error || !allFileIds || !allFolderIds) {
			return { error: 'error getting full tree' + test.error, status: 500 };
		}
		const checkIfTargetInChild = allFolderIds.includes(newParentFolderId);
		if (checkIfTargetInChild) {
			return {
				error: 'you cant move data into its own child data',
				status: 400
			};
		}

		const [fileUpdate, folderUpdate] = await Promise.all([
			supabase
				.from('file')
				.update({ parent_folder: newParentFolderId })
				.in('id', idsToMove)
				.select(),
			supabase
				.from('folder')
				.update({ parent_folder: newParentFolderId })
				.in('id', idsToMove)
				.select()
		]);

		if (fileUpdate.error || folderUpdate.error) {
			return {
				error: 'Update failed: ' + (fileUpdate.error?.message || folderUpdate.error?.message),
				status: 500
			};
		}

		return {
			data: {
				file: fileUpdate,
				folder: folderUpdate
			},
			error: null,
			status: 200
		};
	} catch (error) {
		return {
			error: 'something went wrong while moving data (moveDataService)' + error,
			status: 500
		};
	}
}

export async function getStorageMetadataService() {
	const { data, error, status } = await supabase.rpc('get_filestorage_metrics');
	if (error) {
		console.error('Error fetching metrics:', error);
		return { data: null, error, status: status };
	}

	const row = data[0];

	//add calculate mb
	const metrics: StorageMetrics = {
		...row,
		used_mb: (row.bytes_used / 1024 / 1024).toFixed(2),
		remaining_mb: (row.bytes_remaining / 1024 / 1024).toFixed(2)
	};

	return { data: metrics, error: null, status: status };
}

/* SQL Query needed for function above
CREATE OR REPLACE FUNCTION get_filestorage_metrics()
RETURNS TABLE (
    files_count BIGINT,
    bytes_used BIGINT,
    bytes_remaining BIGINT,
    percent_used NUMERIC
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    quota_limit BIGINT := 52428800; 
    current_usage BIGINT;
BEGIN
    SELECT COALESCE(SUM((metadata->>'size')::bigint), 0)
    INTO current_usage
    FROM storage.objects
    WHERE bucket_id = 'FileStorage'
      AND name NOT LIKE '%.emptyFolderPlaceholder%';

    RETURN QUERY
    SELECT 
        COUNT(*)::BIGINT,
        current_usage::BIGINT,
        (quota_limit - current_usage)::BIGINT,
        ROUND((current_usage::NUMERIC / quota_limit::NUMERIC) * 100, 2)
    FROM storage.objects
    WHERE bucket_id = 'FileStorage'
      AND name NOT LIKE '%.emptyFolderPlaceholder%';
END;
$$;
*/

/* for another time (just for now)
async function getId(names: string[]) {
	const [filesQuery, foldersQuery] = await Promise.all([
		supabase.from('file').select('id, name').in('name', names),
		supabase.from('folder').select('id, name').in('name', names)
	]);

	const foundFileIds = filesQuery.data?.map((f) => f.id) || [];
	const foundFolderIds = foldersQuery.data?.map((f) => f.id) || [];

	const identifiedResults = names.map((id) => {
		if (foundFileIds.includes(id)) {
			return { id, type: 'file' as const };
		}
		if (foundFolderIds.includes(id)) {
			return { id, type: 'folder' as const };
		}
		return { id, type: 'unknown' as const };
	});

	const fileIds = identifiedResults.filter((item) => item.type === 'file').map((item) => item.id);

	const folderIds = identifiedResults
		.filter((item) => item.type === 'folder')
		.map((item) => item.id);

	const unknownIds = identifiedResults
		.filter((item) => item.type === 'unknown')
		.map((item) => item.id);

	console.log(fileIds);
	console.log('------------------------------------------');
	console.log(folderIds);
	console.log('------------------------------------------');
	console.log(unknownIds);
	console.log('------------------------------------------');
	console.log(identifiedResults);

	return { identifiedResults };
	
	const dbRequestResult { data, error, status } = await supabase
		.from('folder')
		.select('id')
		.eq('name', parentName)
		.single();
		
}
*/
