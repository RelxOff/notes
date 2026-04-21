import type { Response } from "express";
//import type { Request, Response } from "express";
import { throwError } from "../../middlewares/errorHandler.js";
import type { DecodedJWTRequest } from "../../interfaces/interface.js";
import { createSharedLinksService } from "../../services/md/sharedLinksService.js";
import { validate as isValidUUID } from "uuid";

export async function createSharedLinksController(
  req: DecodedJWTRequest,
  res: Response,
) {
  try {
    const user = req.user;
    if (!user || !user.userId || !isValidUUID(user.userId))
      throw new Error("user is invalid in authenticated request");
    const fileId = req.body.fileId;
    if (!fileId || !isValidUUID(fileId)) throw new Error("file id is invalid");
    const expires_at = req.body.expires_at;
    let validatedExpiry: string | null = null;
    if (expires_at !== null) {
      const timestamp = Date.parse(expires_at);
      // if its not a number then it throws error
      if (isNaN(timestamp)) throw new Error("invalid expires_at format");
      // create the correct time format but let it still be a string (toISOString is so db can read correct)
      validatedExpiry = new Date(timestamp).toISOString();
    }

    const sharedLink = await createSharedLinksService(
      user.userId,
      fileId,
      validatedExpiry,
    );
    if (sharedLink.error) {
      return throwError(
        "adminPanel-usersController-getSharedLinks",
        "Error: " + sharedLink.error,
        500,
        res,
      );
    }

    return res.status(200).json(sharedLink);
  } catch (error) {
    return throwError(
      "editor-sharedLinksController-createSharedLinks",
      "Error: " + error,
      500,
      res,
    );
  }
}
