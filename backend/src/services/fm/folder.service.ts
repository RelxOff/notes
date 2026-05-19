import { supabase } from "../../index.js";

//dont use supabase error | remove it than remove interface
//import { getParentFolderId } from './fileService';

export const fmFolder = {
  async getAll(parentId: string | null) {
    try {
      let query = supabase.from("folder").select("*");

      if (parentId === null) {
        query = query.is("parent_folder", null);
      } else {
        query = query.eq("parent_folder", parentId);
      }
      const {
        data: foldersData,
        error: foldersError,
        status: statusFolders,
      } = await query;

      if (foldersError) {
        return {
          error: "couldnt get folders: " + foldersError,
          status: statusFolders,
        };
      }
      return { data: foldersData, status: statusFolders };
    } catch (error) {
      return {
        error: "couldnt get folder: " + error,
        status: 500,
      };
    }
  },
  async create(name: string, parentFolderId: string | null, date: string) {
    try {
      const folderExists = await fmFolder.checkExistence(name, parentFolderId);
      if (folderExists.exists || folderExists.error) {
        return {
          error: folderExists.exists
            ? "folder exist error" + folderExists.error
            : "folder error" + folderExists.error,
          status: folderExists.status,
        };
      }
      const {
        data: newFolder,
        error,
        status,
      } = await supabase
        .from("folder")
        .insert([
          {
            name: name,
            created_at: date,
            parent_folder: parentFolderId,
            size: 0,
          },
        ])
        .select();
      if (error) {
        return {
          error: "couldnt create folder in db" + error.message,
          status: status,
        };
      }
      return { data: newFolder, status: status };
    } catch (error) {
      return {
        error: "couldnt create folder: " + error,
        status: 500,
      };
    }
  },
  async rename(
    id: string | null,
    newName: string,
    parentFolderId: string | null,
  ) {
    try {
      const folderExists = await fmFolder.checkExistence(
        newName,
        parentFolderId,
      );
      if (folderExists.exists) {
        return { error: folderExists.error, status: folderExists.status };
      } else if (!folderExists.exists) {
        // continue
      } else {
        return { error: folderExists.error, status: folderExists.status };
      }
      const { data, error, status } = await supabase
        .from("folder")
        .update({ name: newName })
        .eq("id", id)
        .select();
      if (error || !data || data.length === 0) {
        throw new Error("could rename folder in database");
      }
      const updatedFolder = data[0];
      return { data: updatedFolder, status: status };
    } catch (error) {
      return {
        status: 500,
        error: "couldnt rename Folder: " + error,
      };
    }
  },
  async checkExistence(folderName: string, parentFolderId: string | null) {
    try {
      let query = supabase
        .from("folder")
        .select("*", { count: "exact", head: true })
        .eq("name", folderName);

      // because of uuid could be null
      if (parentFolderId === null) {
        query = query.is("parent_folder", null);
      } else {
        query = query.eq("parent_folder", parentFolderId);
      }

      const { count, error } = await query;

      // count = 1 combination exists if not then not but if null then db request error

      if (error) {
        return { error: error.message, exists: false, status: 500 };
      } else if (count === null) {
        return { error: "db request unsuccessful", exists: false, status: 500 };
      }

      if (count > 0) {
        return {
          exists: true,
          status: 409,
          error: null,
        };
      }

      return {
        exists: false,
        status: 200,
        error: null,
      };
    } catch (error) {
      return {
        exists: false,
        error: "Error checking folder existence: " + error,
        status: 500,
      };
    }
  },
};
/*
async function checkFolderExists(
  folderName: string,
  parentFolderId: string | null,
) {
  try {
    let query = supabase
      .from("folder")
      .select("*", { count: "exact", head: true })
      .eq("name", folderName);

    // because of uuid could be null
    if (parentFolderId === null) {
      query = query.is("parent_folder", null);
    } else {
      query = query.eq("parent_folder", parentFolderId);
    }

    const { count, error } = await query;

    // count = 1 combination exists if not then not but if null then db request error

    if (error) {
      return { error: error.message, exists: false, status: 500 };
    } else if (count === null) {
      return { error: "db request unsuccessful", exists: false, status: 500 };
    }

    if (count > 0) {
      return {
        exists: true,
        status: 409,
        error: null,
      };
    }

    return {
      exists: false,
      status: 200,
      error: null,
    };
  } catch (error) {
    return {
      exists: false,
      error: "Error checking folder existence: " + error,
      status: 500,
    };
  }
}
export async function getFolderService(parentId: string | null) {
  try {
    let query = supabase.from("folder").select("*");

    if (parentId === null) {
      query = query.is("parent_folder", null);
    } else {
      query = query.eq("parent_folder", parentId);
    }
    const {
      data: foldersData,
      error: foldersError,
      status: statusFolders,
    } = await query;

    if (foldersError) {
      return {
        error: "couldnt get folders: " + foldersError,
        status: statusFolders,
      };
    }
    return { data: foldersData, status: statusFolders };
  } catch (error) {
    return {
      error: "couldnt get folder: " + error,
      status: 500,
    };
  }
}
export async function createFolderSevice(
  name: string,
  parentFolderId: string | null,
  date: string,
) {
  try {
    const folderExists = await checkFolderExists(name, parentFolderId);
    if (folderExists.exists || folderExists.error) {
      return {
        error: folderExists.exists
          ? "folder exist error" + folderExists.error
          : "folder error" + folderExists.error,
        status: folderExists.status,
      };
    }
    const {
      data: newFolder,
      error,
      status,
    } = await supabase
      .from("folder")
      .insert([
        {
          name: name,
          created_at: date,
          parent_folder: parentFolderId,
          size: 0,
        },
      ])
      .select();
    if (error) {
      return {
        error: "couldnt create folder in db" + error.message,
        status: status,
      };
    }
    return { data: newFolder, status: status };
  } catch (error) {
    return {
      error: "couldnt create folder: " + error,
      status: 500,
    };
  }
}

export async function renameFolderService(
  id: string | null,
  newName: string,
  parentFolderId: string | null,
) {
  try {
    const folderExists = await checkFolderExists(newName, parentFolderId);
    if (folderExists.exists) {
      return { error: folderExists.error, status: folderExists.status };
    } else if (!folderExists.exists) {
      // continue
    } else {
      return { error: folderExists.error, status: folderExists.status };
    }
    const { data, error, status } = await supabase
      .from("folder")
      .update({ name: newName })
      .eq("id", id)
      .select();
    if (error || !data || data.length === 0) {
      throw new Error("could rename folder in database");
    }
    const updatedFolder = data[0];
    return { data: updatedFolder, status: status };
  } catch (error) {
    return {
      status: 500,
      error: "couldnt rename Folder: " + error,
    };
  }
}
*/
