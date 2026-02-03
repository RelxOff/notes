export interface IJWTData {
	jwtToken: string;
	username: string;
}
export interface SupabaseError extends Error {
	status: number;
}
