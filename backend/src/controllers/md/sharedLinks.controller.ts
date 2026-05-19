import type { Response, Request } from "express";
//import type { Request, Response } from "express";
import { throwError } from "../../middlewares/errorHandler.middleware.js";
import { mdSharedLink } from "../../services/md/sharedLinks.service.js";
import { MDschema } from "../../schema/md.schema.js";
import { IdSchema } from "../../schema/other.schema.js";

export const mdSharedLinkController = {
  async create(req: Request, res: Response) {
    try {
      const user = req.user;
      const fileId = req.body.fileId;

      const userIdCheck = IdSchema.safeParse(user.userId);
      if (!userIdCheck.success) {
        const message =
          userIdCheck.error.issues[0]?.message ?? "invalid user uuid";
        throw new Error(`uuid error: ${message}`);
      }
      const validatedUserId = userIdCheck.data;

      const fileIdCheck = IdSchema.safeParse(fileId);
      if (!fileIdCheck.success) {
        const message = fileIdCheck.error.issues[0]?.message ?? "invalid uuid";
        throw new Error(`uuid error: ${message}`);
      }
      const validatedFileId = fileIdCheck.data;

      // check date convert to iso and utc or null
      const expires_at = req.body.expires_at;
      const DateCheck = MDschema.shape.expires_at.safeParse(expires_at);
      if (!DateCheck.success) {
        const message = DateCheck.error.issues[0]?.message ?? "invalid Date";
        return res.status(400).json({ error: `expiry date error: ${message}` });
      }
      // if date ok then convert to iso if not then its null
      const finalUtcDate = DateCheck.data ? DateCheck.data.toISOString() : null;
      /* old thing
    let validatedExpiry: string | null = null;
    if (expires_at !== null) {
      const timestamp = Date.parse(expires_at);
      // if its not a number then it throws error
      if (isNaN(timestamp)) throw new Error("invalid expires_at format");
      // create the correct time format but let it still be a string (toISOString is so db can read correct)
      validatedExpiry = new Date(timestamp).toISOString();
    }*/

      const sharedLink = await mdSharedLink.create(
        validatedUserId,
        validatedFileId,
        finalUtcDate,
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
  },
};
/* 
export async function createSharedLinksController(req: Request, res: Response) {
  try {
    const user = req.user;
    const fileId = req.body.fileId;

    const userIdCheck = IdSchema.safeParse(user.userId);
    if (!userIdCheck.success) {
      const message =
        userIdCheck.error.issues[0]?.message ?? "invalid user uuid";
      throw new Error(`uuid error: ${message}`);
    }
    const validatedUserId = userIdCheck.data;

    const fileIdCheck = IdSchema.safeParse(fileId);
    if (!fileIdCheck.success) {
      const message = fileIdCheck.error.issues[0]?.message ?? "invalid uuid";
      throw new Error(`uuid error: ${message}`);
    }
    const validatedFileId = fileIdCheck.data;

    // check date convert to iso and utc or null
    const expires_at = req.body.expires_at;
    const DateCheck = MDschema.shape.expires_at.safeParse(expires_at);
    if (!DateCheck.success) {
      const message = DateCheck.error.issues[0]?.message ?? "invalid Date";
      return res.status(400).json({ error: `expiry date error: ${message}` });
    }
    // if date ok then convert to iso if not then its null
    const finalUtcDate = DateCheck.data ? DateCheck.data.toISOString() : null;
    // old thing
    // let validatedExpiry: string | null = null;
    // if (expires_at !== null) {
    //   const timestamp = Date.parse(expires_at);
    //   if its not a number then it throws error
    //   if (isNaN(timestamp)) throw new Error("invalid expires_at format");
    //   create the correct time format but let it still be a string (toISOString is so db can read correct)
    //   validatedExpiry = new Date(timestamp).toISOString();
    // }

    const sharedLink = await mdSharedLink.create(
      validatedUserId,
      validatedFileId,
      finalUtcDate,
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
 */
