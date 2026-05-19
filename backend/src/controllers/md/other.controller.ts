import type { Request, Response } from "express";
import { throwError } from "../../middlewares/errorHandler.middleware.js";
import { mdOther } from "../../services/md/other.service.js";
import { IdSchema } from "../../schema/other.schema.js";
import { MDschema, sortOrderInputSchema } from "../../schema/md.schema.js";

export const mdOtherController = {
  async getTreeStructure(req: Request, res: Response) {
    try {
      const data = await mdOther.getTreeStructure();

      if (data.error) {
        return throwError(
          "md-otherController-getTree",
          "get tree error: " + data.error,
          500,
          res,
        );
      }
      return res.status(200).json(data);
    } catch (error) {
      return throwError(
        "md-otherController-getTree",
        "get tree error: " + error,
        500,
        res,
      );
    }
  },
  async swapSortOrder(req: Request, res: Response) {
    try {
      const { type, updates } = sortOrderInputSchema.parse(req.body);
      const [itemA, itemB] = updates;

      updates.forEach((item) => {
        const itemIdCheck = IdSchema.safeParse(item.id);
        if (!itemIdCheck.success) {
          const message =
            itemIdCheck.error.issues[0]?.message ?? "invalid uuid";
          throw new Error(`item uuid error: ${message}`);
        }
        item.id = itemIdCheck.data;
        // prettier-ignore
        const itemSortOrderCheck = MDschema.shape.positiveNumber.safeParse(item.sort_order);
        if (!itemSortOrderCheck.success) {
          const message =
            itemSortOrderCheck.error.issues[0]?.message ??
            "invalid sort order number";
          throw new Error(`sort order error: ${message}`);
        }
        item.sort_order = itemSortOrderCheck.data;
      });

      if (type !== "folder" && type !== "file")
        throw new Error("type is invalid");
      if (!itemA || !itemB) throw new Error("item A or B undefined/ null");

      const result = await mdOther.swapSortOrder(type, itemA, itemB);

      if (result.error) {
        return throwError(
          "md-otherController-swapSortOrder",
          "swap order error: " + result.error,
          500,
          res,
        );
      }
      return res.status(200).json(result.data);
    } catch (error) {
      return throwError(
        "md-otherController-swapSortOrder",
        "swap order error: " + error,
        500,
        res,
      );
    }
  },
};
/* 
export async function getTreeStructure(req: Request, res: Response) {
  try {
    const data = await mdOther.getTreeStructure();

    if (data.error) {
      return throwError(
        "md-otherController-getTree",
        "get tree error: " + data.error,
        500,
        res,
      );
    }
    return res.status(200).json(data);
  } catch (error) {
    return throwError(
      "md-otherController-getTree",
      "get tree error: " + error,
      500,
      res,
    );
  }
}

export async function swapSortOrder(req: Request, res: Response) {
  try {
    const { type, updates } = sortOrderInputSchema.parse(req.body);
    const [itemA, itemB] = updates;

    updates.forEach((item) => {
      const itemIdCheck = IdSchema.safeParse(item.id);
      if (!itemIdCheck.success) {
        const message = itemIdCheck.error.issues[0]?.message ?? "invalid uuid";
        throw new Error(`item uuid error: ${message}`);
      }
      item.id = itemIdCheck.data;
      // prettier-ignore
      const itemSortOrderCheck = MDschema.shape.positiveNumber.safeParse(item.sort_order);
      if (!itemSortOrderCheck.success) {
        const message =
          itemSortOrderCheck.error.issues[0]?.message ??
          "invalid sort order number";
        throw new Error(`sort order error: ${message}`);
      }
      item.sort_order = itemSortOrderCheck.data;
    });

    if (type !== "folder" && type !== "file")
      throw new Error("type is invalid");
    if (!itemA || !itemB) throw new Error("item A or B undefined/ null");

    const result = await mdOther.swapSortOrder(type, itemA, itemB);

    if (result.error) {
      return throwError(
        "md-otherController-swapSortOrder",
        "swap order error: " + result.error,
        500,
        res,
      );
    }
    return res.status(200).json(result.data);
  } catch (error) {
    return throwError(
      "md-otherController-swapSortOrder",
      "swap order error: " + error,
      500,
      res,
    );
  }
}
 */
