import { fmFolder } from "./folderService.js";
import { fmFile } from "./fileService.js";
import { supabase } from "../../index.js";
import { type StorageMetrics } from "../../interfaces/interface.js";
import mime from "mime-types";
import { removeLastExtension } from "../../utils/fileNameUtils.js";

// todo change location of interface to interface.ts
interface SvarFileItem {
  id: string; // svar path for time so with ext
  uuid: string;
  parent: string; // svar path for time so without ext bc folder
  date: Date;
  size: number;
  name: string; // name with ext
  type: "file" | "folder";
  ext: string;
  data: SvarFileItem | null; // for folder but for file = null
}

interface FolderTreeObject {
  uuid: string; // uuid for structure
  name: string; // name for copy
  parent: string | null; // the parent uuid can be null because root folder can have no parent if it is in root
  size: number | 0;
  childrenFiles: [string, string, string, number][] | null; // UUID, Name, Mimetype and size of childern files
  childrenFolders: FolderTreeObject[] | null; // recursion
}

export const fmData = {
  // todo response format
  /*[
    { // the folder object
        "count": 17,
        "lazy": true,
        "date": "2024-04-03 16:24:52",
        "value": "Books",
        "id": "/Books", //<-- its a path as id need to create it instead of just giving back id //todo create function for this
        "type": "folder"
    },
    { // the file object
      "size": 234,
      "date": "2024-04-03 16:24:53",
      "value": "Info.txt",
      "id": "/Info.txt",//<-- its a path as id need to create it instead of just giving back id
      "type": "file"
    }
]*/
  async getAll() {
    try {
      const { data: allFiles, error: fileError } = await supabase
        .from("file")
        .select("*");
      if (fileError) throw fileError;

      const { data: allFolders, error: folderError } = await supabase
        .from("folder")
        .select("*");
      if (folderError) throw folderError;

      //for creating path
      const folderMap = new Map(
        allFolders.map((f) => [
          f.id,
          { name: f.name, parentId: f.parent_folder },
        ]),
      );
      // full path
      // todo move into own function not function in function
      function getFullPath(
        name: string,
        parentId: string | number | null,
      ): string {
        let path = name;
        let currentParentId = parentId;

        while (currentParentId && currentParentId !== 0) {
          const parent = folderMap.get(currentParentId as string);
          if (!parent) break;

          path = `${parent.name}/${path}`;
          currentParentId = parent.parentId;
        }

        return path;
      }

      const mappedFolders = allFolders.map((item) => {
        const folderNameWithExt = `${item.name}`;
        const test = getFullPath(folderNameWithExt, item.parent_folder);

        return {
          // nam with path
          id: test,
          // for idk
          uuid: item.id,
          // name
          value: item.name,
          // for folder icon and bredcrumb thing on the left
          type: "folder",
          parent: item.parent_folder || 0,
          size: item.size || 0,
          date: item.created_at,
        };
      });
      const mappedFiles = allFiles.map((item) => {
        const fileNameWithExt = `${item.name}.${mime.extension(item.mimetype)}`;
        const test = getFullPath(fileNameWithExt, item.parent_folder);
        return {
          // name with path and extension
          id: test,
          // for idk
          uuid: item.id,
          //name
          value: item.name + "." + mime.extension(item.mimetype),
          parent: item.parent_folder || 0,
          // for file icon
          type: mime.extension(item.mimetype),
          size: item.size || 0,
          date: item.created_at,
          url: item.file_url,
        };
      });

      return { data: [...mappedFolders, ...mappedFiles], error: null };
    } catch (error) {
      return {
        error: "couldnt get all data " + error,
        status: 500,
      };
    }
  },
  async getAllInFolder(path: string[] | null) {
    try {
      let parentUUID: string | null = null;
      if (path !== null) {
        parentUUID = await getUuidFromPath(path);
      }
      const allFolders = await fmFolder.getAll(parentUUID);
      if (allFolders.error) {
        return {
          error: "coudlnt get folders " + allFolders.error,
          status: allFolders.status,
        };
      }
      const formattedFolders = (allFolders.data || []).map((f) => ({
        id: f.id,
        value: f.name,
        parent: f.parent_folder ?? 0,
        type: "folder",
        date: f.created_at,
      }));

      const allFiles = await fmFile.getAll(parentUUID);
      if (allFiles.error) {
        return {
          error: "couldnt get files " + allFiles.error,
          status: allFiles.status,
        };
      }
      const formattedFiles = (allFiles.data ?? []).map((file) => {
        const extension = mime.extension(file.mimetype) || "file";
        return {
          id: file.id,
          value: `${file.name}.${extension}`,
          parent: file.parent_folder ?? 0,
          type: extension,
          size: file.size,
          date: file.created_at,
        };
      });

      const mergedData = [...formattedFolders, ...formattedFiles];
      return { data: mergedData, status: 200, error: null };
      /*
      const allFolders = await getFolderService(parentId);
      if (allFolders.error) {
      	return { error: 'coudlnt get folders ' + allFolders.error, status: allFolders.status };
      }
      const formattedFolders = (allFolders.data || []).map((f) => ({
      	id: f.id,
      	value: f.name,
      	parent: f.parent_folder ?? 0,
      	type: 'folder',
      	date: f.created_at
      }));

      const allFiles = await getFilesService(parentId);
      if (allFiles.error) {
      	return { error: 'couldnt get files ' + allFiles.error, status: allFiles.status };
      }
      const formattedFiles = (allFiles.data ?? []).map((file) => {
      	const extension = mime.extension(file.mimetype) || 'file';

      	return {
      		id: file.id,
      		value: `${file.name}.${extension}`,
      		parent: file.parent_folder ?? 0,
      		type: extension,
      		size: file.size,
      		date: file.created_at
      	};
      });
			*/
    } catch (error) {
      return {
        error: "couldnt get data in folder " + error,
        status: 500,
      };
    }
  },
  // todo update size of parent folder
  async deleteAny(fileIds: string[], folderIds: string[]) {
    try {
      const subFileIds = await getFullTree(folderIds);
      const combinedFileIds = [...fileIds, ...(subFileIds.allFileIds ?? [])];
      // console.log(folderIds);
      // console.log('----------------');
      // console.log(combinedFileIds);
      // console.log('----------------');
      //! what if storage delete ok but db db delete nok then there is a ghos data set?
      const fileDeleteResult = await deleteFiles(fileIds, combinedFileIds); // only deletes files in root folder (root = folder which is given)
      const folderDeleteResult = await deleteFolders(folderIds); // deletes all other files because of CASCADE (foreign key is on CASCADE)
      if (fileDeleteResult.error || folderDeleteResult.error) {
        return {
          error:
            "error with deleting folders and/ or files! " +
            fileDeleteResult.error +
            folderDeleteResult.error,
          status: 500,
        };
      }
      return {
        data: {
          deletedFilesDB: fileDeleteResult.data?.database,
          deletedFilesStorage: fileDeleteResult.data?.storage,
          deletedFoldersDB: folderDeleteResult.data,
        },
        error: null,
        status: 200,
      };
    } catch (error) {
      return {
        error: "couldnt delete data" + error,
        status: 500,
      };
    }
  },
  async move(data: SvarFileItem[], target: string) {
    try {
      console.log(data);
      console.log(target);

      const { files, folders } = data.reduce(
        (acc, item) => {
          if (item.type === "file") {
            acc.files.push(item);
          } else if (item.type === "folder") {
            acc.folders.push(item);
          }
          return acc;
        },
        {
          files: [] as SvarFileItem[],
          folders: [] as SvarFileItem[],
        },
      );

      const existingNames = await getItemNamesFromParent(target);

      // --------------------------------- file ---------------------------------
      const copiedFileNames: [string, string][] = files.map((file) => {
        // create object array with name and mimetype
        const mimetype = mime.lookup(file.ext);
        const name = removeLastExtension(file.name);
        return [name, mimetype] as [string, string];
      });
      const existingFileNames: [string, string][] = (
        existingNames.file ?? []
      ).map((f) => [f.name as string, f.mimetype as string]);
      const newFileNames = getUniqueFileNames(
        copiedFileNames,
        existingFileNames,
      );
      console.log(newFileNames);

      const fileUpdates = files.map((item, i) => ({
        id: item.uuid,
        parent_folder: target,
        name: newFileNames[i],
        size: item.size,
        created_at: item.date,
        file_url: `test-url.com/${item.uuid}`,
        mimetype: mime.lookup(item.ext),
      }));

      const [fileRes] = await Promise.all([
        supabase.from("file").upsert(fileUpdates),
      ]);

      console.log(fileRes);

      // --------------------------------- folder ---------------------------------
      // create new folder names
      const copiedFolderNames = folders.map((folder) => folder.name);
      const existingFolderNames =
        existingNames.folder?.map((f) => f.name) ?? [];
      const newFolderNames = getUniqueFolderNames(
        copiedFolderNames,
        existingFolderNames,
      ); // new names for folders
      console.log(newFolderNames);

      const folderUpdates = folders.map((item, i) => ({
        id: item.uuid,
        parent_folder: target,
        name: newFolderNames[i],
        size: item.size,
        created_at: item.date,
      }));

      const [folderRes] = await Promise.all([
        supabase.from("folder").upsert(folderUpdates),
      ]);

      console.log(folderRes);

      return {
        data: {
          file: fileRes,
          folder: folderRes,
        },
        error: null,
        status: 200,
      };
    } catch (error) {
      return {
        error:
          "something went wrong while moving data (moveDataService)" + error,
        status: 500,
      };
    }
  },
  async getStorageMetadata() {
    const { data, error, status } = await supabase.rpc(
      "get_filestorage_metrics",
    );
    if (error) {
      console.error("error fetching metrics: ", error);
      return { data: null, error: error, status: status };
    }

    const row = data[0];

    // todo only calculates to mb not to gb and more
    //add calculate mb
    const metrics: StorageMetrics = {
      ...row,
      used_mb: (row.bytes_used / 1024 / 1024).toFixed(2),
      remaining_mb: (row.bytes_remaining / 1024 / 1024).toFixed(2),
    };

    return { data: metrics, error: null, status: status };
  },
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
  async getFolderInfo(folderId: string | null) {
    try {
      const numberOfChildItems = await getItemCountInFolder(folderId);
      if (numberOfChildItems.data) {
        const fullTree = await getFullTree(numberOfChildItems.data.folders.ids);

        // merges 2 arrays into 1 with fallback || and ... is so it is an array not an object array
        // set is no duplicates and array.from is so its an array
        const finalFolderIds = Array.from(
          new Set([
            ...(numberOfChildItems.data?.folders?.ids || []),
            ...(fullTree?.allFolderIds || []),
          ]),
        );
        const finalFileIds = Array.from(
          new Set([
            ...(numberOfChildItems.data?.files?.ids || []),
            ...(fullTree?.allFileIds || []),
          ]),
        );

        const sum = finalFileIds.length + finalFolderIds.length;
        const sizeResult = await getStorageFileSize(finalFileIds);
        if (sizeResult.error) {
          return { error: sizeResult.error, status: sizeResult.status };
        }
        return { data: { folderSize: sizeResult, childrenCount: sum } };
      }
    } catch (error) {
      return {
        error:
          "something went wrong while getting folder info (getFolderInfoService) " +
          error,
        status: 500,
      };
    }
  },
  async download(id: string) {
    try {
      const { data: dbRequestData, error: dbRequestError } = await supabase
        .from("file")
        .select("name, mimetype")
        .eq("id", id)
        .single();
      if (dbRequestError || !dbRequestData) {
        return {
          data: null,
          error:
            "couldnt get info from to be downloaded item: " +
            dbRequestError.message,
          status: 500,
        };
      }
      const fileExt = mime.extension(dbRequestData.mimetype);
      const fileName = dbRequestData.name;
      const fileNameWithExt = fileName + "." + fileExt;

      const { data: downloadRequestData, error: downloadRequestError } =
        await supabase.storage.from("FileStorage").createSignedUrl(id, 60, {
          download: fileNameWithExt,
        });
      if (downloadRequestError || !downloadRequestData) {
        return {
          data: null,
          error:
            "couldnt get item from bucket: " + downloadRequestError.message,
          status: 500,
        };
      }
      return { data: downloadRequestData, error: null, status: 200 };
    } catch (error) {
      return {
        data: null,
        error: "couldnt download data: " + error,
        status: 500,
      };
    }
  },
  async copy(target: SvarFileItem, data: SvarFileItem[]) {
    try {
      console.log("test");
      const { files, folders } = data.reduce(
        (acc, item) => {
          if (item.type === "file") {
            acc.files.push(item);
          } else if (item.type === "folder") {
            acc.folders.push(item);
          }
          return acc;
        },
        {
          files: [] as SvarFileItem[],
          folders: [] as SvarFileItem[],
        },
      );

      // give error back if both are empty
      if (!files.length && !folders.length) {
        return { data: null, error: "nothing to copy", status: 400 };
      }
      // get existing names
      const existingNames = await getItemNamesFromParent(target?.uuid ?? null);
      // ------------------------- file -------------------------
      if (files.length > 0) {
        // create new file names
        const copiedFileNames: [string, string][] = files.map((file) => {
          // create object array with name and mimetype
          const mimetype = mime.lookup(file.ext);
          const name = removeLastExtension(file.name);
          return [name, mimetype] as [string, string];
        });
        const existingFileNames: [string, string][] = (
          existingNames.file ?? []
        ).map((f) => [f.name as string, f.mimetype as string]);
        const newFileNames = getUniqueFileNames(
          copiedFileNames,
          existingFileNames,
        );

        // create files in root
        files.forEach(async (files, i) => {
          const newName = newFileNames[i];
          if (!newName) return;

          const newFileUuid = crypto.randomUUID();
          const mimetype = mime.lookup(files.ext);
          // copy data in storage
          const { error: storageError } = await supabase.storage
            .from("FileStorage")
            .copy(files.uuid, newFileUuid);

          if (storageError)
            throw new Error("couldnt create file copy in storage");
          // create new db entries
          const { error: dbError } = await supabase
            .from("file")
            .insert({
              id: newFileUuid,
              name: newName, // name without ext
              mimetype: mimetype,
              size: files.size,
              parent_folder: target.uuid ?? null,
              file_url: `place holder url.com/${newFileUuid}`,
              status: "complete",
            })
            .select()
            .single();
          if (dbError)
            console.error("data set couldnt be copied in db", dbError);
        });
      }
      // ------------------------- folder -------------------------
      if (folders.length > 0) {
        // create new folder names
        const copiedFolderNames = folders.map((folder) => folder.name);
        const existingFolderNames =
          existingNames.folder?.map((f) => f.name) ?? [];
        const newFolderNames = getUniqueFolderNames(
          copiedFolderNames,
          existingFolderNames,
        ); // new names for folders

        // create folders in root
        // creates for each folder in root new object with its full tree
        const folderTreeResults: FolderTreeObject[] = await Promise.all(
          folders.map(async (f) => {
            // gets the tree of every root folder
            return await getFullFolderStructure(f.uuid);
          }),
        );

        for (let i = 0; i < folderTreeResults.length; i++) {
          const tree = folderTreeResults[i]!; // maybe do check and remove !!
          const validatedName = newFolderNames[i]!;

          // start of recursion creating folder and their children
          await copyFolderRecursive(tree, target.uuid ?? null, validatedName);
        }
      }

      // maybe get all new data and return
      return { data: null, error: null, status: 200 };
    } catch (error) {
      return { data: null, error: "couldnt copy data: " + error, status: 500 };
    }
  },
};

async function getUuidFromPath(path: string[]): Promise<string | null> {
  //const segments = path.split('/').filter(Boolean); // ['testing', 'tester']
  let currentParentId: string | null = null;
  console.log("test", path);

  for (const folder of path) {
    let query = supabase.from("folder").select("id").eq("name", folder);
    if (currentParentId === null) {
      query = query.is("parent_folder", null);
    } else {
      query = query.eq("parent_folder", currentParentId);
    }
    const { data, error } = await query.single();
    if (error || !data) {
      console.error(
        `folder (${folder}) couldnt be found with this parent folder ${currentParentId}`,
      );
      return null;
    }
    currentParentId = data.id;
  }
  return currentParentId;
}

async function deleteFiles(
  idsToDeleteInDB: string[],
  idsToDeleteInStorage: string[],
) {
  try {
    if (!idsToDeleteInStorage || idsToDeleteInStorage.length === 0)
      return { data: null, status: 204 };
    const db = await deleteFilesData(idsToDeleteInDB);
    if (db.error) {
      return {
        error: "couldnt delete files in database" + db.error,
        status: db.status,
      };
    }
    const storage = await deleteFilesStorage(idsToDeleteInStorage);
    if (storage.error) {
      return {
        data: { database: db.data, storage: storage.data },
        error: "couldnt delete files in storage" + storage.error,
        status: storage.status,
      };
    }

    return {
      data: { database: db.data, storage: storage.data },
      status: { dbStatus: db.status, storageStatus: storage.status },
    };
  } catch (error) {
    return {
      error: "deleteFiles - couldnt delete files" + error,
      status: 500,
    };
  }
}

async function deleteFilesData(ids: string[]) {
  try {
    const { data, error } = await supabase
      .from("file")
      .delete()
      .in("id", ids)
      .select();

    if (error) {
      return { error: error.message, status: 500 };
    }
    return { data, status: 200 };
  } catch (error) {
    return {
      error: "deleteFilesData - couldnt delete files" + error,
      status: 500,
    };
  }
}

async function deleteFilesStorage(ids: string[]) {
  try {
    const { data, error } = await supabase.storage
      .from("FileStorage")
      .remove(ids);
    if (error) {
      return { data: null, error: error.message, status: 500 };
    }
    return { data, status: 200 };
  } catch (error) {
    return {
      error: "deleteFilesStorage - couldnt delete files" + error,
      status: 500,
    };
  }
}

async function deleteFolders(ids: string[]) {
  try {
    const db = await deleteFoldersData(ids);
    if (db.error) {
      return {
        error: "couldnt delete folders in database" + db.error,
        status: db.status,
      };
    }
    return { data: db.data, status: db.status };
  } catch (error) {
    return {
      error: "deleteFolders - couldnt delete folders" + error,
      status: 500,
    };
  }
}
async function deleteFoldersData(ids: string[]) {
  try {
    const { data, error } = await supabase
      .from("folder")
      .delete()
      .in("id", ids)
      .select();

    if (error) {
      return { error: error.message, status: 500 };
    }

    return { data, status: 200 };
  } catch (error) {
    return {
      error: "deleteFoldersData | couldnt delete folders" + error,
      status: 500,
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
        supabase.from("file").select("id").in("parent_folder", foldersToScan),
        supabase.from("folder").select("id").in("parent_folder", foldersToScan),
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
    return {
      error: "something went wrong while getting full tree" + error,
      status: 500,
    };
  }
}

// : is default value
function formatBytes(bytes: number, decimals: number = 2): string {
  if (bytes === 0) return "0 Bytes";
  // 1KB = 1024 bits
  const k = 1024;
  // if decimals less than 0 --> 0 (following is after the ?) if decimals = 0 --> if decimals > 0 --> decimals
  const dm = decimals < 0 ? 0 : decimals;
  // interface
  const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB"];
  // calculates how oft bytes can be divided by 1024 so bytes/ 1024 and then the result of this / 1024 an so on
  // and then based on how oft it can be divided the size tag is given (--> in sizes array)
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  // math.pow --> divides bytes by 10124 by the power of i (size)
  // --> removes numbers to desired decimal
  // --> add size interface
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

async function getStorageFileSize(fileIds: string[]) {
  try {
    const { data, error } = await supabase.storage.from("FileStorage").list();

    if (error) throw error;
    if (!data) return { total: 0, formatted: "0 Bytes" };
    // data is reduced to the ids	which are also in fileIds
    // acc (accumulator | temporary variable) is a variable which starts on 0 and then to it is added every size of the file
    // acc = totalSizeBytes at the end
    // file is the object in the data array which is currently edited/ used
    const totalSizeBytes = data.reduce((acc, file) => {
      if (fileIds.includes(file.name)) {
        return acc + (file.metadata?.size || 0);
      }
      return acc;
    }, 0);
    // format size to readable format
    return {
      total: totalSizeBytes,
      formatted: formatBytes(totalSizeBytes),
      status: 200,
    };
  } catch (error) {
    return { error, status: 500 };
  }
}

async function getItemCountInFolder(folderId: string | null) {
  try {
    // count exact counts the rows with the given filter in the database
    const fileQuery = supabase.from("file").select("id", { count: "exact" });
    const folderQuery = supabase
      .from("folder")
      .select("id", { count: "exact" });

    if (folderId === null) {
      fileQuery.is("parent_folder", null);
      folderQuery.is("parent_folder", null);
    } else {
      fileQuery.eq("parent_folder", folderId);
      folderQuery.eq("parent_folder", folderId);
    }
    // execute all queries at once
    const [filesResult, foldersResult] = await Promise.all([
      fileQuery,
      folderQuery,
    ]);

    if (filesResult.error) throw filesResult.error;
    if (foldersResult.error) throw foldersResult.error;

    // extract ids
    const fileIds = filesResult.data?.map((f) => f.id) || [];
    const folderIds = foldersResult.data?.map((f) => f.id) || [];

    const totalItems = (filesResult.count || 0) + (foldersResult.count || 0);

    return {
      data: {
        total: totalItems,
        files: {
          count: filesResult.count || 0,
          ids: fileIds,
        },
        folders: {
          count: foldersResult.count || 0,
          ids: folderIds,
        },
      },
      status: 200,
    };
  } catch (error) {
    return { data: null, error: "Could not get items: " + error, status: 500 };
  }
}

async function getFullFolderStructure(
  folderUuid: string,
): Promise<FolderTreeObject> {
  // load data of root folder/ check if folder exists
  const { data: folder, error } = await supabase
    .from("folder")
    .select("id, name, parent_folder, size")
    .eq("id", folderUuid)
    .single();

  if (error || !folder) {
    throw new Error(`root folder uuid couldnt be found/ gotten ${folderUuid}`);
  }

  // get all children data of root folder at the same time
  const [filesResponse, subFoldersResponse] = await Promise.all([
    supabase
      .from("file")
      .select("id, name, mimetype, size")
      .eq("parent_folder", folderUuid),
    supabase.from("folder").select("id").eq("parent_folder", folderUuid),
  ]);

  // add files data to the array (tupel)
  const childrenFiles: [string, string, string, number][] = filesResponse.data
    ? filesResponse.data.map((f) => [f.id, f.name, f.mimetype, f.size])
    : [];

  // recursion of every subfolder
  const childrenFolders: FolderTreeObject[] = [];
  if (subFoldersResponse.data && subFoldersResponse.data.length > 0) {
    // Wir warten, bis alle Unterbäume generiert wurden
    const folderPromises = subFoldersResponse.data.map((sub) =>
      getFullFolderStructure(sub.id),
    );
    childrenFolders.push(...(await Promise.all(folderPromises)));
  }

  // return everything in one object
  return {
    uuid: folder.id,
    name: folder.name,
    parent: folder.parent_folder,
    size: folder.size,
    childrenFiles: childrenFiles.length > 0 ? childrenFiles : null,
    childrenFolders: childrenFolders.length > 0 ? childrenFolders : null,
  };
}

async function getItemNamesFromParent(parentId: string | null) {
  if (parentId === null) {
    const [fileNames, folderNames] = await Promise.all([
      supabase
        .from("file")
        .select("name, mimetype")
        .is("parent_folder", parentId),
      supabase.from("folder").select("name").is("parent_folder", parentId),
    ]);
    return { file: fileNames.data, folder: folderNames.data };
  } else {
    const [fileNames, folderNames] = await Promise.all([
      supabase
        .from("file")
        .select("name, mimetype")
        .eq("parent_folder", parentId),
      supabase.from("folder").select("name").eq("parent_folder", parentId),
    ]);
    return { file: fileNames.data, folder: folderNames.data };
  }
}

function getUniqueFolderNames(
  namesToCopy: string[],
  existingNames: string[],
): string[] {
  const finalNames: string[] = [];
  // track existing names
  const occupied = [...existingNames];
  // ai/ web help cause regex
  const copyRegex = / \(copy \d+\)$/;

  for (const originalName of namesToCopy) {
    const baseName = originalName.replace(copyRegex, ""); // cut the copy x from name
    let currentName = originalName;
    let counter = 1;

    // test if already exists an add copy x
    while (occupied.includes(currentName)) {
      currentName = `${baseName} (copy ${counter})`;
      counter++;
    }

    // add to existing names
    occupied.push(currentName);
    finalNames.push(currentName);
  }

  return finalNames;
}

function getUniqueFileNames(
  filesToCopy: [string, string][],
  existingFiles: [string, string][],
): string[] {
  const finalNames: string[] = [];
  // track existing names
  const occupied = [...existingFiles];
  const copyRegex = / \(copy \d+\)$/;
  for (const [originalName, mimeType] of filesToCopy) {
    const baseName = originalName.replace(copyRegex, ""); // cut the copy x from name
    let nameToTest = originalName;
    let counter = 1;

    // test if already exists an add copy x
    while (
      occupied.some(
        ([exName, exMime]) => exName === nameToTest && exMime === mimeType,
      )
    ) {
      // let explain a bit
      console.log(nameToTest);
      nameToTest = `${baseName} (copy ${counter})`;
      counter++;
      console.log(nameToTest);
    }

    // add to existing names
    occupied.push([nameToTest, mimeType]);
    finalNames.push(nameToTest);
  }

  return finalNames;
}

// big ai help
async function copyFolderRecursive(
  tree: FolderTreeObject,
  newParentId: string | null,
  folderName: string,
) {
  try {
    const newFolderUuid = crypto.randomUUID();

    // create folder (one of the root)
    const { error: folderError } = await supabase.from("folder").insert({
      id: newFolderUuid,
      name: folderName,
      parent_folder: newParentId,
      size: tree.size,
    });

    if (folderError) throw new Error(folderError.message);

    // copy data of children files
    const filesToCopy = tree.childrenFiles ?? []; // fallback if null to null
    // create children files in db and storage
    // promise so all at once --> no ghost items
    if (filesToCopy.length > 0) {
      await Promise.all(
        filesToCopy.map(async ([oldUuid, name, mimeType, size]) => {
          const newFileUuid = crypto.randomUUID();
          await supabase.storage.from("FileStorage").copy(oldUuid, newFileUuid);
          await supabase
            .from("file")
            .insert({
              id: newFileUuid,
              name: name,
              mimetype: mimeType,
              size: size,
              parent_folder: newFolderUuid,
              file_url: `place holder url.com/${newFileUuid}`,
            })
            .select()
            .single();
        }),
      );
    }

    // copy sub folder and then execute the function again for each sub folder
    // promise so all at once --> no ghost items
    const subFolders = tree.childrenFolders ?? []; // fallback
    if (subFolders.length > 0) {
      await Promise.all(
        subFolders.map(async (subTree) => {
          // Rekursiver Aufruf
          await copyFolderRecursive(subTree, newFolderUuid, subTree.name);
        }),
      );
    }
  } catch (error) {
    return error;
  }
}

function isReservedName(name: string): boolean {
  // list of reserved names (they could be troubeling if used)
  const forbidden = [
    "admin",
    "root",
    "system",
    "config",
    "bin",
    "body",
    "undefined",
    "null",
    "none",
  ];
  // return boolean
  return forbidden.includes(name.toLowerCase().trim());
}

export function isValidItemName(name: string): boolean {
  // 1check for empty or whitespaces
  if (!name || name.trim().length === 0) {
    console.error("validation failed: name is empty");
    return false;
  }
  // check length
  if (name.length > 255) {
    console.error("validation failed: name exceeds 255 characters");
    return false;
  }
  // check for illegal characters because they could destroy/ irretate system
  const illegalChars = /[\\/:*?"<>|@]/;
  if (illegalChars.test(name)) {
    console.error("validation vailed: contains illegal characters");
    return false;
  }
  // check for reserved names
  if (isReservedName(name)) return false;

  return true;
}
/*
// todo response format
// [
//     { // the folder object
//         "count": 17,
//         "lazy": true,
//         "date": "2024-04-03 16:24:52",
//         "value": "Books",
//         "id": "/Books", //<-- its a path as id need to create it instead of just giving back id //todo create function for this
//         "type": "folder"
//     },
//     { // the file object
//       "size": 234,
//       "date": "2024-04-03 16:24:53",
//       "value": "Info.txt",
//       "id": "/Info.txt",//<-- its a path as id need to create it instead of just giving back id
//       "type": "file"
//     }
// ]

export async function getAllDataService() {
  try {
    const { data: allFiles, error: fileError } = await supabase
      .from("file")
      .select("*");
    if (fileError) throw fileError;
    const { data: allFolders, error: folderError } = await supabase
      .from("folder")
      .select("*");
    if (folderError) throw folderError;

    //for creating path
    const folderMap = new Map(
      allFolders.map((f) => [
        f.id,
        { name: f.name, parentId: f.parent_folder },
      ]),
    );
    // full path
    // todo move into own function not function in function
    function getFullPath(
      name: string,
      parentId: string | number | null,
    ): string {
      let path = name;
      let currentParentId = parentId;

      while (currentParentId && currentParentId !== 0) {
        const parent = folderMap.get(currentParentId as string);
        if (!parent) break;

        path = `${parent.name}/${path}`;
        currentParentId = parent.parentId;
      }

      return path;
    }

    const mappedFolders = allFolders.map((item) => {
      const folderNameWithExt = `${item.name}`;
      const test = getFullPath(folderNameWithExt, item.parent_folder);

      return {
        // nam with path
        id: test,
        // for idk
        uuid: item.id,
        // name
        value: item.name,
        // for folder icon and bredcrumb thing on the left
        type: "folder",
        parent: item.parent_folder || 0,
        size: item.size || 0,
        date: item.created_at,
      };
    });
    const mappedFiles = allFiles.map((item) => {
      const fileNameWithExt = `${item.name}.${mime.extension(item.mimetype)}`;
      const test = getFullPath(fileNameWithExt, item.parent_folder);
      return {
        // name with path and extension
        id: test,
        // for idk
        uuid: item.id,
        //name
        value: item.name + "." + mime.extension(item.mimetype),
        parent: item.parent_folder || 0,
        // for file icon
        type: mime.extension(item.mimetype),
        size: item.size || 0,
        date: item.created_at,
        url: item.file_url,
      };
    });

    return { data: [...mappedFolders, ...mappedFiles], error: null };
  } catch (error) {
    return {
      error: "couldnt get all data " + error,
      status: 500,
    };
  }
}

// get all folders and files with the gatallfolders and getallfiles function
// todo update response format (check if the / for the id is needed)
// [
//     { // the folder object
//         "count": 17,
//         "lazy": true,
//         "date": "2024-04-03 16:24:52",
//         "value": "Books",
//         "id": "/Books",//<-- its a path as id need to create it instead of just giving back id
//         "type": "folder"
//     },
//     { // the file object
//       "size": 234,
//       "date": "2024-04-03 16:24:53",
//       "value": "Info.txt",
//       "id": "/Info.txt",//<-- its a path as id need to create it instead of just giving back id
//       "type": "file"
//     }
// ]
export async function getAllDataInFolderService(path: string[] | null) {
  try {
    let parentUUID: string | null = null;
    if (path !== null) {
      parentUUID = await getUuidFromPath(path);
    }
    const allFolders = await fmFolder.getAll(parentUUID);
    if (allFolders.error) {
      return {
        error: "coudlnt get folders " + allFolders.error,
        status: allFolders.status,
      };
    }
    const formattedFolders = (allFolders.data || []).map((f) => ({
      id: f.id,
      value: f.name,
      parent: f.parent_folder ?? 0,
      type: "folder",
      date: f.created_at,
    }));

    const allFiles = await fmFile.getAll(parentUUID);
    if (allFiles.error) {
      return {
        error: "couldnt get files " + allFiles.error,
        status: allFiles.status,
      };
    }
    const formattedFiles = (allFiles.data ?? []).map((file) => {
      const extension = mime.extension(file.mimetype) || "file";
      return {
        id: file.id,
        value: `${file.name}.${extension}`,
        parent: file.parent_folder ?? 0,
        type: extension,
        size: file.size,
        date: file.created_at,
      };
    });

    const mergedData = [...formattedFolders, ...formattedFiles];
    return { data: mergedData, status: 200, error: null };

    // const allFolders = await getFolderService(parentId);
    // if (allFolders.error) {
    // 	return { error: 'coudlnt get folders ' + allFolders.error, status: allFolders.status };
    // }
    // const formattedFolders = (allFolders.data || []).map((f) => ({
    // 	id: f.id,
    // 	value: f.name,
    // 	parent: f.parent_folder ?? 0,
    // 	type: 'folder',
    // 	date: f.created_at
    // }));

    // const allFiles = await getFilesService(parentId);
    // if (allFiles.error) {
    // 	return { error: 'couldnt get files ' + allFiles.error, status: allFiles.status };
    // }
    // const formattedFiles = (allFiles.data ?? []).map((file) => {
    // 	const extension = mime.extension(file.mimetype) || 'file';

    // 	return {
    // 		id: file.id,
    // 		value: `${file.name}.${extension}`,
    // 		parent: file.parent_folder ?? 0,
    // 		type: extension,
    // 		size: file.size,
    // 		date: file.created_at
    // 	};
    // });

    // const mergedData = [...formattedFolders, ...formattedFiles];
    // return { data: mergedData, status: 200, error: null };
  } catch (error) {
    return {
      error: "couldnt get data in folder " + error,
      status: 500,
    };
  }
}

// todo need to update size of parent folder
export async function deleteAnyService(fileIds: string[], folderIds: string[]) {
  try {
    const subFileIds = await getFullTree(folderIds);
    const combinedFileIds = [...fileIds, ...(subFileIds.allFileIds ?? [])];
    // console.log(folderIds);
    // console.log('----------------');
    // console.log(combinedFileIds);
    // console.log('----------------');
    //! what if storage delete ok but db db delete nok then there is a ghos data set?
    const fileDeleteResult = await deleteFiles(fileIds, combinedFileIds); // only deletes files in root folder (root = folder which is given)
    const folderDeleteResult = await deleteFolders(folderIds); // deletes all other files because of CASCADE (foreign key is on CASCADE)
    if (fileDeleteResult.error || folderDeleteResult.error) {
      return {
        error:
          "error with deleting folders and/ or files! " +
          fileDeleteResult.error +
          folderDeleteResult.error,
        status: 500,
      };
    }
    return {
      data: {
        deletedFilesDB: fileDeleteResult.data?.database,
        deletedFilesStorage: fileDeleteResult.data?.storage,
        deletedFoldersDB: folderDeleteResult.data,
      },
      error: null,
      status: 200,
    };
  } catch (error) {
    return {
      error: "couldnt delete data" + error,
      status: 500,
    };
  }
}

export async function moveDataService(data: SvarFileItem[], target: string) {
  try {
    console.log(data);
    console.log(target);

    const { files, folders } = data.reduce(
      (acc, item) => {
        if (item.type === "file") {
          acc.files.push(item);
        } else if (item.type === "folder") {
          acc.folders.push(item);
        }
        return acc;
      },
      {
        files: [] as SvarFileItem[],
        folders: [] as SvarFileItem[],
      },
    );

    const existingNames = await getItemNamesFromParent(target);

    // --------------------------------- file ---------------------------------
    const copiedFileNames: [string, string][] = files.map((file) => {
      // create object array with name and mimetype
      const mimetype = mime.lookup(file.ext);
      const name = removeLastExtension(file.name);
      return [name, mimetype] as [string, string];
    });
    const existingFileNames: [string, string][] = (
      existingNames.file ?? []
    ).map((f) => [f.name as string, f.mimetype as string]);
    const newFileNames = getUniqueFileNames(copiedFileNames, existingFileNames);
    console.log(newFileNames);

    const fileUpdates = files.map((item, i) => ({
      id: item.uuid,
      parent_folder: target,
      name: newFileNames[i],
      size: item.size,
      created_at: item.date,
      file_url: `test-url.com/${item.uuid}`,
      mimetype: mime.lookup(item.ext),
    }));

    const [fileRes] = await Promise.all([
      supabase.from("file").upsert(fileUpdates),
    ]);

    console.log(fileRes);

    // --------------------------------- folder ---------------------------------
    // create new folder names
    const copiedFolderNames = folders.map((folder) => folder.name);
    const existingFolderNames = existingNames.folder?.map((f) => f.name) ?? [];
    const newFolderNames = getUniqueFolderNames(
      copiedFolderNames,
      existingFolderNames,
    ); // new names for folders
    console.log(newFolderNames);

    const folderUpdates = folders.map((item, i) => ({
      id: item.uuid,
      parent_folder: target,
      name: newFolderNames[i],
      size: item.size,
      created_at: item.date,
    }));

    const [folderRes] = await Promise.all([
      supabase.from("folder").upsert(folderUpdates),
    ]);

    console.log(folderRes);

    return {
      data: {
        file: fileRes,
        folder: folderRes,
      },
      error: null,
      status: 200,
    };
  } catch (error) {
    return {
      error: "something went wrong while moving data (moveDataService)" + error,
      status: 500,
    };
  }
}
// todo idk if just give back bits and not formatted version (example is as below)
// {
//     "free": 23181557760,
//     "total": 83204141056,
//     "used": 60022583296
// }
export async function getStorageMetadataService() {
  const { data, error, status } = await supabase.rpc("get_filestorage_metrics");
  if (error) {
    console.error("error fetching metrics: ", error);
    return { data: null, error: error, status: status };
  }

  const row = data[0];

  // todo only calculates to mb not to gb and more
  //add calculate mb
  const metrics: StorageMetrics = {
    ...row,
    used_mb: (row.bytes_used / 1024 / 1024).toFixed(2),
    remaining_mb: (row.bytes_remaining / 1024 / 1024).toFixed(2),
  };

  return { data: metrics, error: null, status: status };
}

// SQL Query needed for function above
// CREATE OR REPLACE FUNCTION get_filestorage_metrics()
// RETURNS TABLE (
//     files_count BIGINT,
//     bytes_used BIGINT,
//     bytes_remaining BIGINT,
//     percent_used NUMERIC
// )
// LANGUAGE plpgsql
// SECURITY DEFINER
// AS $$
// DECLARE
//     quota_limit BIGINT := 52428800;
//     current_usage BIGINT;
// BEGIN
//     SELECT COALESCE(SUM((metadata->>'size')::bigint), 0)
//     INTO current_usage
//     FROM storage.objects
//     WHERE bucket_id = 'FileStorage'
//       AND name NOT LIKE '%.emptyFolderPlaceholder%';

//     RETURN QUERY
//     SELECT
//         COUNT(*)::BIGINT,
//         current_usage::BIGINT,
//         (quota_limit - current_usage)::BIGINT,
//         ROUND((current_usage::NUMERIC / quota_limit::NUMERIC) * 100, 2)
//     FROM storage.objects
//     WHERE bucket_id = 'FileStorage'
//       AND name NOT LIKE '%.emptyFolderPlaceholder%';
// END;
// $$;

// todo update response format (instead of formating bits give back raw bits)
// { response example
//     "Size": 47597382, //  the folder size
//     "Count": 17 // the number of items in a folder
// }
export async function getFolderInfoService(folderId: string | null) {
  try {
    const numberOfChildItems = await getItemCountInFolder(folderId);
    if (numberOfChildItems.data) {
      const fullTree = await getFullTree(numberOfChildItems.data.folders.ids);

      // merges 2 arrays into 1 with fallback || and ... is so it is an array not an object array
      // set is no duplicates and array.from is so its an array
      const finalFolderIds = Array.from(
        new Set([
          ...(numberOfChildItems.data?.folders?.ids || []),
          ...(fullTree?.allFolderIds || []),
        ]),
      );
      const finalFileIds = Array.from(
        new Set([
          ...(numberOfChildItems.data?.files?.ids || []),
          ...(fullTree?.allFileIds || []),
        ]),
      );

      const sum = finalFileIds.length + finalFolderIds.length;
      const sizeResult = await getStorageFileSize(finalFileIds);
      if (sizeResult.error) {
        return { error: sizeResult.error, status: sizeResult.status };
      }
      return { data: { folderSize: sizeResult, childrenCount: sum } };
    }
  } catch (error) {
    return {
      error:
        "something went wrong while getting folder info (getFolderInfoService) " +
        error,
      status: 500,
    };
  }
}

// folders cant be download because SVAR Filemanager doesnt let you so no implementation
export async function downloadDataService(id: string) {
  try {
    const { data: dbRequestData, error: dbRequestError } = await supabase
      .from("file")
      .select("name, mimetype")
      .eq("id", id)
      .single();
    if (dbRequestError || !dbRequestData) {
      return {
        data: null,
        error:
          "couldnt get info from to be downloaded item: " +
          dbRequestError.message,
        status: 500,
      };
    }
    const fileExt = mime.extension(dbRequestData.mimetype);
    const fileName = dbRequestData.name;
    const fileNameWithExt = fileName + "." + fileExt;

    const { data: downloadRequestData, error: downloadRequestError } =
      await supabase.storage.from("FileStorage").createSignedUrl(id, 60, {
        download: fileNameWithExt,
      });
    if (downloadRequestError || !downloadRequestData) {
      return {
        data: null,
        error: "couldnt get item from bucket: " + downloadRequestError.message,
        status: 500,
      };
    }
    return { data: downloadRequestData, error: null, status: 200 };
  } catch (error) {
    return {
      data: null,
      error: "couldnt download data: " + error,
      status: 500,
    };
  }
}

export async function copyDataService(
  target: SvarFileItem,
  data: SvarFileItem[],
) {
  try {
    console.log("test");
    const { files, folders } = data.reduce(
      (acc, item) => {
        if (item.type === "file") {
          acc.files.push(item);
        } else if (item.type === "folder") {
          acc.folders.push(item);
        }
        return acc;
      },
      {
        files: [] as SvarFileItem[],
        folders: [] as SvarFileItem[],
      },
    );

    // give error back if both are empty
    if (!files.length && !folders.length) {
      return { data: null, error: "nothing to copy", status: 400 };
    }
    // get existing names
    const existingNames = await getItemNamesFromParent(target?.uuid ?? null);
    // ------------------------- file -------------------------
    if (files.length > 0) {
      // create new file names
      const copiedFileNames: [string, string][] = files.map((file) => {
        // create object array with name and mimetype
        const mimetype = mime.lookup(file.ext);
        const name = removeLastExtension(file.name);
        return [name, mimetype] as [string, string];
      });
      const existingFileNames: [string, string][] = (
        existingNames.file ?? []
      ).map((f) => [f.name as string, f.mimetype as string]);
      const newFileNames = getUniqueFileNames(
        copiedFileNames,
        existingFileNames,
      );

      // create files in root
      files.forEach(async (files, i) => {
        const newName = newFileNames[i];
        if (!newName) return;

        const newFileUuid = crypto.randomUUID();
        const mimetype = mime.lookup(files.ext);
        // copy data in storage
        const { error: storageError } = await supabase.storage
          .from("FileStorage")
          .copy(files.uuid, newFileUuid);

        if (storageError)
          throw new Error("couldnt create file copy in storage");
        // create new db entries
        const { error: dbError } = await supabase
          .from("file")
          .insert({
            id: newFileUuid,
            name: newName, // name without ext
            mimetype: mimetype,
            size: files.size,
            parent_folder: target.uuid ?? null,
            file_url: `place holder url.com/${newFileUuid}`,
            status: "complete",
          })
          .select()
          .single();
        if (dbError) console.error("data set couldnt be copied in db", dbError);
      });
    }
    // ------------------------- folder -------------------------
    if (folders.length > 0) {
      // create new folder names
      const copiedFolderNames = folders.map((folder) => folder.name);
      const existingFolderNames =
        existingNames.folder?.map((f) => f.name) ?? [];
      const newFolderNames = getUniqueFolderNames(
        copiedFolderNames,
        existingFolderNames,
      ); // new names for folders

      // create folders in root
      // creates for each folder in root new object with its full tree
      const folderTreeResults: FolderTreeObject[] = await Promise.all(
        folders.map(async (f) => {
          // gets the tree of every root folder
          return await getFullFolderStructure(f.uuid);
        }),
      );

      for (let i = 0; i < folderTreeResults.length; i++) {
        const tree = folderTreeResults[i]!; // maybe do check and remove !!
        const validatedName = newFolderNames[i]!;

        // start of recursion creating folder and their children
        await copyFolderRecursive(tree, target.uuid ?? null, validatedName);
      }
    }

    // maybe get all new data and return
    return { data: null, error: null, status: 200 };
  } catch (error) {
    return { data: null, error: "couldnt copy data: " + error, status: 500 };
  }
}
*/
/* maybe use later idk
function removeLastExtension(texts: string[]): string[] {
	// .map() geht jedes Element durch und wendet die Logik an
	return texts.map((text) => {
		const lastDotIndex = text.lastIndexOf('.');

		if (lastDotIndex === -1) {
			return text;
		}

		return text.substring(0, lastDotIndex);
	});
}
*/
// todo create rename function with reposne:
/*{
  result:
   {
    id:"/New name",
    name:"New name"
   }
}*/

// todo create copy function with response:
/*{
  result:
  [
    {
      id: "/Code/Music",
      name:"/Music"
    },
    {
      id: "/Code/Cards",
      name:"/Cards"
    },
  ]
}*/

// todo create move function with response:
/*{
  result:
  [
    {
      id: "/Code/Music",
      name:"/Music"
    },
    {
      id: "/Code/Cards",
      name:"/Cards"
    },
  ]
}*/
