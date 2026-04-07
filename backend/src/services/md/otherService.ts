import { type MDTree, type MDTreeFile } from "../../interfaces/interface.js";
import { supabase } from "../../index.js";

export async function getTreeStructureService() {
  try {
    // get all ids from folders that are in root
    const { data: foldersInRoot, error: foldersInRootError } = await supabase
      .from("md_folders")
      .select("id")
      .is("parent_folder", null)
      .order("sort_order", { ascending: true });

    if (foldersInRootError) {
      throw new Error("couldnt get folder uuids in root");
    }
    // create the full tree for each folder recursivly
    const folderTreeResults: MDTree[] = await Promise.all(
      foldersInRoot.map(async (f) => {
        return await createTree(f.id, ""); // id and "" --> path 0
      }),
    );
    // get files in root
    const { data: filesInRoot, error: filesInRootError } = await supabase
      .from("md_files")
      .select("id, name, sort_order")
      .is("parent_folder", null)
      .order("sort_order", { ascending: true });
    if (filesInRootError) {
      throw new Error("couldnt get folder uuids in root");
    }
    // put recieved files in MDTree array
    const filesInRootResult: MDTree[] = filesInRoot.map((f) => {
      return {
        id: f.id,
        name: f.name,
        parent_folder: null,
        type: "file",
        sort_order: f.sort_order,
        path: f.name,
        childrenFiles: null,
        childrenFolders: null,
      } as MDTree;
    });
    // merge folder and file array
    const fullTRee: MDTree[] = [...folderTreeResults, ...filesInRootResult];
    return { data: fullTRee, error: null, status: 200 };
  } catch (error) {
    return {
      data: null,
      error: "tree generation failed | " + error,
      status: 500,
    };
  }
}

// name is a bit off
// this function gets the children item and its children of each item in null
export async function createTree(
  folderId: string,
  parentPath: string,
): Promise<MDTree> {
  try {
    // get id, name and parent folder
    const { data: folder, error: folderError } = await supabase
      .from("md_folders")
      .select("id, name, parent_folder, sort_order")
      .eq("id", folderId)
      .single();

    if (folderError || !folder) {
      throw new Error(`folder not found: ${folderId}`);
    }

    // check if parent path is provided
    let currentPath = folder.name.toLowerCase();
    if (parentPath !== "") {
      currentPath = `${parentPath}/${folder.name.toLowerCase()}`;
    }

    // get all ids and names based on parent folder id
    const [filesRes, subFoldersRes] = await Promise.all([
      supabase
        .from("md_files")
        .select("id, name, sort_order")
        .eq("parent_folder", folderId)
        .order("sort_order", { ascending: true }),
      supabase
        .from("md_folders")
        .select("id")
        .eq("parent_folder", folderId)
        .order("sort_order", { ascending: true }),
    ]);

    // create files array
    let childrenFiles: MDTreeFile[] | null = null;
    // if file in folder then map to MDTreeFile
    if (filesRes.data && filesRes.data.length > 0) {
      childrenFiles = filesRes.data.map((f) => {
        return {
          id: f.id,
          name: f.name,
          parent_folder: folderId,
          type: "file",
          sort_order: f.sort_order,
          path: `${currentPath}/${f.name.toLowerCase()}`,
        };
      });
    }

    // creat folders array
    let childrenFolders: MDTree[] | null = null;
    // if folders then map recursivly
    if (subFoldersRes.data && subFoldersRes.data.length > 0) {
      const folderPromises = subFoldersRes.data.map((sub) => {
        // We pass the currentPath DOWN to the next level
        return createTree(sub.id, currentPath);
      });
      childrenFolders = await Promise.all(folderPromises);
    }
    // return all folders and files
    return {
      id: folder.id,
      name: folder.name,
      parent_folder: folder.parent_folder,
      type: "folder",
      sort_order: folder.sort_order,
      path: currentPath,
      childrenFiles,
      childrenFolders,
    };
  } catch (error) {
    console.error("generating tree failed: ", error);
    throw error;
  }
}
