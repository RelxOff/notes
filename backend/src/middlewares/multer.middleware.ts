import multer from "multer";

const memoryStorage = multer.memoryStorage();

export const uploadMiddleware = multer({ storage: memoryStorage });
