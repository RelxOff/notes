import type { Request, Response } from "express";
import { throwError } from "../../middlewares/errorHandler.middleware.js";
import { sharedLink } from "../../services/adminPanel/sharedLinks.service.js";
import { validate as isValidUUID } from "uuid";

export const sharedLinkController = {
  async getAll(req: Request, res: Response) {
    try {
      const users = await sharedLink.getAll();
      if (users.error) {
        return throwError(
          "adminPanel-sharedLinksController-getSharedLinks",
          "Error: " + users.error,
          500,
          res,
        );
      }
      return res.status(200).json(users.data);
    } catch (error) {
      return throwError(
        "adminPanel-sharedLinksController-getSharedLinks",
        "Error: " + error,
        500,
        res,
      );
    }
  },
  async delete(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      if (!isValidUUID(id)) throw new Error("id is not a uuid");
      const deletedLink = await sharedLink.delete(id);
      if (deletedLink.error) {
        return throwError(
          "adminPanel-sharedLinksController-deleteSharedLink",
          "Error: " + deletedLink.error,
          500,
          res,
        );
      }
      return res.status(deletedLink.status).json(deletedLink.data);
    } catch (error) {
      return throwError(
        "adminPanel-sharedLinksController-deleteSharedLink",
        "Error: " + error,
        500,
        res,
      );
    }
  },
};
/* 
export async function getSharedLinksController(req: Request, res: Response) {
  try {
    const users = await sharedLink.getAll();
    if (users.error) {
      return throwError(
        "adminPanel-sharedLinksController-getSharedLinks",
        "Error: " + users.error,
        500,
        res,
      );
    }
    return res.status(200).json(users.data);
  } catch (error) {
    return throwError(
      "adminPanel-sharedLinksController-getSharedLinks",
      "Error: " + error,
      500,
      res,
    );
  }
}
export async function deleteSharedLinkController(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    if (!isValidUUID(id)) throw new Error("id is not a uuid");
    const deletedLink = await sharedLink.delete(id);
    if (deletedLink.error) {
      return throwError(
        "adminPanel-sharedLinksController-deleteSharedLink",
        "Error: " + deletedLink.error,
        500,
        res,
      );
    }
    return res.status(deletedLink.status).json(deletedLink.data);
  } catch (error) {
    return throwError(
      "adminPanel-sharedLinksController-deleteSharedLink",
      "Error: " + error,
      500,
      res,
    );
  }
}
*/
