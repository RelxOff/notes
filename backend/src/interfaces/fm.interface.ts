export interface SvarFileItem {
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

export interface FolderTreeObject {
  uuid: string; // uuid for structure
  name: string; // name for copy
  parent: string | null; // the parent uuid can be null because root folder can have no parent if it is in root
  size: number | 0;
  childrenFiles: [string, string, string, number][] | null; // UUID, Name, Mimetype and size of childern files
  childrenFolders: FolderTreeObject[] | null; // recursion
}
export interface FileUploadData {
  id: string;
  name: string;
  parent_folder: string | null;
  mimetype: string;
  file_url: string;
  size: number;
}
export interface FileStorageData {
  id: string;
  mimetype: string;
  buffer: Buffer;
}
export interface StorageMetrics {
  files_count: number;
  bytes_used: number;
  bytes_remaining: number;
  percent_used: number;
  used_mb: string;
  remaining_mb: string;
}
