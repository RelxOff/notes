export interface IJWTData {
	jwtToken: string;
	username: string;
}
export interface SupabaseError extends Error {
	status: number;
}
export interface FileUploadData {
	id: string;
	name: string;
	parent_folder: string | null;
	file_path: string;
	file_url: string;
}
export interface FileStorageData {
	id: string;
	mimetype: string;
	buffer: Buffer;
}
export interface DeleteResult {
	id: string;
	error: string | null;
	deleted: boolean;
}
