import { type Request } from "express";

export interface IJWTData {
  // still in use? -----------------------------------------------------------------
  jwtToken: string;
  email: string;
}
export interface UserPayload {
  userId: string;
  email: string;
  role: string;
  username?: string;
}
// extend the Request with user
export interface AuthenticatedRequest extends Request {
  //! still needed?
  user: UserPayload;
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
// for editor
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
export interface RateLimitedRequest extends Request {
  rateLimit: {
    limit: number;
    current: number;
    remaining: number;
    resetTime: Date;
  };
}
export interface DecodedJWTRequest extends Request {
  //! is this needed because of the global thing
  user: {
    userId: string;
    email: string;
    role: string;
    iat: number; // issued at
    exp: number;
  };
}
