import type { Request, Response } from "express";
import { throwError } from "../../middlewares/errorHandler.js";
import { getSharedLinksService } from "../../services/adminPanel/sharedLinksService.js";

export async function getSharedLinksController(req: Request, res: Response) {
  try {
    const users = await getSharedLinksService();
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
