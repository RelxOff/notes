import type { Request, Response } from "express";
import { throwError } from "../../middlewares/errorHandler.middleware.js";
import { publicSharedLink } from "../../services/public/sharedLink.service.js";

export const publicSharedLinkController = {
  async getContent(req: Request, res: Response) {
    try {
      const token = req.params.token as string;
      if (token.length !== 64 || !token) throw new Error("token invalid");
      const sharedLink = await publicSharedLink.getContent(token);
      if (sharedLink.error) {
        return throwError(
          "public-getSharedLinkController-getSharedLinkContent",
          "couldnt get shared link content: " + sharedLink.error,
          500,
          res,
        );
      }
      return res.status(200).json(sharedLink.data);
    } catch (error) {
      return throwError(
        "public-getSharedLinkController-getSharedLinkContent",
        "couldnt get shared link content: " + error,
        500,
        res,
      );
    }
  },
};

/* export async function getSharedLinkContentController(
  req: Request,
  res: Response,
) {
  try {
    const token = req.params.token as string;
    if (token.length !== 64 || !token) throw new Error("token invalid");
    const sharedLink = await publicSharedLink.getContent(token);
    if (sharedLink.error) {
      return throwError(
        "public-getSharedLinkController-getSharedLinkContent",
        "couldnt get shared link content: " + sharedLink.error,
        500,
        res,
      );
    }
    return res.status(200).json(sharedLink.data);
  } catch (error) {
    return throwError(
      "public-getSharedLinkController-getSharedLinkContent",
      "couldnt get shared link content: " + error,
      500,
      res,
    );
  }
} */
