export interface MDTree {
  id: string;
  name: string;
  parent_folder: string | null;
  type: "folder" | "file";
  path: string;
  childrenFiles: MDTreeFile[] | null; // id, name, parent folder, type, path
  childrenFolders: MDTree[] | null;
  sort_order: number;
}
export interface MDTreeFile {
  id: string;
  name: string;
  parent_folder: string | null;
  type: "folder" | "file";
  path: string;
  sort_order: number;
}
export interface SwapOrder {
  id: string;
  sort_order: number;
}
