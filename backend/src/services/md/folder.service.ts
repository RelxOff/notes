import { supabase } from "../../index.js";

export const mdFolder = {
  async create(name: string, parentId: string | null) {
    try {
      const folderExists = await mdFolder.checkExistence(name, parentId);
      if (folderExists.exists || folderExists.error) {
        return {
          // statement ? true : false
          error: folderExists.exists
            ? "folder exist error " + folderExists.error
            : "folder error " + folderExists.error,
          status: folderExists.status,
        };
      }
      const {
        data: newFolder,
        error,
        status,
      } = await supabase
        .from("md_folders")
        .insert([{ name: name, parent_folder: parentId }]) //idk about date is it default in supabase if not need to look out for so Format is timestampz
        .select();
      if (error) {
        return {
          error: "couldnt create MD folder in db" + error.message,
          status: status,
        };
      }
      return { data: newFolder, error: null, status: 201 }; // todo return mdtree fromat too for sidepanel tree
    } catch (error) {
      return {
        data: null,
        error: "error creating MD folder: " + error,
        status: 500,
      };
    }
  },
  async delete(id: string) {
    try {
      //* the sub items (file and folder) should be deleted by supabase because the foregin key parent folder has cascade setting on for deletion
      const { data, error } = await supabase
        .from("md_folders")
        .delete()
        .eq("id", id)
        .select();
      if (error) {
        return {
          data: null,
          error: "delete error in db: " + error,
          status: 500,
        };
      } else if (!data) {
        return { data: null, error: null, status: 200 };
      }
      return { data: data[0].id, error: null, status: 200 };
    } catch (error) {
      return {
        data: null,
        error: "error deleting MD folder: " + error,
        status: 500,
      };
    }
  },
  async rename(id: string, newName: string) {
    try {
      const { data, error } = await supabase
        .from("md_folders")
        .update({ name: newName })
        .eq("id", id)
        .select();
      if (error) {
        return {
          data: null,
          error: "rename error in db: " + error,
          status: 500,
        };
      }
      return { data: data, error: null, status: 200 };
    } catch (error) {
      return {
        data: null,
        error: "error renaming folder: " + error,
        status: 500,
      };
    }
  },
  async checkExistence(folderName: string, parentFolderId: string | null) {
    try {
      let query = supabase
        .from("md_folders")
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

      // is in 2 parts cause i cant do + error.message if count = null
      if (error) {
        return { error: error.message, exists: false, status: 500 };
      } else if (count === null) {
        return { error: "db request error", exists: false, status: 500 };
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
async function checkMDFolderExists(
  folderName: string,
  parentFolderId: string | null,
) {
  try {
    let query = supabase
      .from("md_folders")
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

    // is in 2 parts cause i cant do + error.message if count = null
    if (error) {
      return { error: error.message, exists: false, status: 500 };
    } else if (count === null) {
      return { error: "db request error", exists: false, status: 500 };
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

export async function createFolderService(
  name: string,
  parentId: string | null,
) {
  try {
    const folderExists = await checkMDFolderExists(name, parentId);
    if (folderExists.exists || folderExists.error) {
      return {
        // statement ? true : false
        error: folderExists.exists
          ? "folder exist error " + folderExists.error
          : "folder error " + folderExists.error,
        status: folderExists.status,
      };
    }
    const {
      data: newFolder,
      error,
      status,
    } = await supabase
      .from("md_folders")
      .insert([{ name: name, parent_folder: parentId }]) //idk about date is it default in supabase if not need to look out for so Format is timestampz
      .select();
    if (error) {
      return {
        error: "couldnt create MD folder in db" + error.message,
        status: status,
      };
    }
    return { data: newFolder, error: null, status: 201 }; // todo return mdtree fromat too for sidepanel tree
  } catch (error) {
    return {
      data: null,
      error: "error creating MD folder: " + error,
      status: 500,
    };
  }
}

export async function deleteFolderService(id: string) {
  try {
    //* the sub items (file and folder) should be deleted by supabase because the foregin key parent folder has cascade setting on for deletion
    const { data, error } = await supabase
      .from("md_folders")
      .delete()
      .eq("id", id)
      .select();
    if (error) {
      return { data: null, error: "delete error in db: " + error, status: 500 };
    } else if (!data) {
      return { data: null, error: null, status: 200 };
    }
    return { data: data[0].id, error: null, status: 200 };
  } catch (error) {
    return {
      data: null,
      error: "error deleting MD folder: " + error,
      status: 500,
    };
  }
}

export async function renameFolderService(id: string, newName: string) {
  try {
    const { data, error } = await supabase
      .from("md_folders")
      .update({ name: newName })
      .eq("id", id)
      .select();
    if (error) {
      return { data: null, error: "rename error in db: " + error, status: 500 };
    }
    return { data: data, error: null, status: 200 };
  } catch (error) {
    return {
      data: null,
      error: "error renaming folder: " + error,
      status: 500,
    };
  }
}
*/
