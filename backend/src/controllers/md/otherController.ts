import type { Request, Response } from "express";
import { throwError } from "../../middlewares/errorHandler.js";
import { getTreeStructureService } from "../../services/md/otherService.js";

export async function getTreeStructure(req: Request, res: Response) {
  try {
    const data = await getTreeStructureService();
    if (data.error) {
      return throwError(
        "md-otherController-getTree",
        "couldnt get tree structure: " + data.error,
        500,
        res,
      );
    }
    return res.status(200).json(data);
  } catch (error) {
    return throwError(
      "md-otherController-getTree",
      "couldnt get tree structure: " + error,
      500,
      res,
    );
  }
}
