import type { Request, Response } from "express";
import { throwError } from "../../middlewares/errorHandler.js";
import {
  getTreeStructureService,
  swapSortOrderService,
} from "../../services/md/otherService.js";
import { validate as isValidUUID } from "uuid";
import { z } from "zod";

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

export async function swapSortOrder(req: Request, res: Response) {
  try {
    const { type, updates } = updateSortSchema.parse(req.body);
    const [itemA, itemB] = updates;

    if (type !== "folder" && type !== "file")
      throw new Error("type is invalid");
    if (!itemA || !itemB) throw new Error("item A or B undefined/ null");

    const result = await swapSortOrderService(type, itemA, itemB);
    if (result.error) {
      return throwError(
        "md-otherController-swapSortOrder",
        "couldnt swap sort_order values: " + result.error,
        500,
        res,
      );
    }
    return res.status(200).json(result.data);
  } catch (error) {
    return throwError(
      "md-otherController-swapSortOrder",
      "couldnt swap sort_order values: " + error,
      500,
      res,
    );
  }
}

const updateSortSchema = z.object({
  type: z.enum(["file", "folder"]),

  updates: z
    .array(
      z.object({
        id: z.string().uuid("invalid uuid format"),
        sort_order: z.number().min(0, "sort_order negative or invalid"),
      }),
    )
    .length(2, "you must provide exactly 2 items to swap"),
});
