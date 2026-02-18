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
export interface StorageMetrics {
	files_count: number;
	bytes_used: number;
	bytes_remaining: number;
	percent_used: number;
	used_mb: string;
	remaining_mb: string;
}
