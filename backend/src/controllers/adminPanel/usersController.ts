import type { Request, Response } from "express";
import { throwError } from "../../middlewares/errorHandler.js";
import {
  getUsersService,
  getSharedLinksService,
} from "../../services/adminPanel/usersService.js";

export async function getUsersController(req: Request, res: Response) {
  try {
    const users = await getUsersService();
    if (users.error) {
      return throwError(
        "adminPanel-usersController-getUsers",
        "Error: " + users.error,
        500,
        res,
      );
    }
    return res.status(200).json(users.data);
  } catch (error) {
    return throwError(
      "adminPanel-usersController-getUsers",
      "Error: " + error,
      500,
      res,
    );
  }
}

export async function getSharedLinksController(req: Request, res: Response) {
  try {
    const users = await getSharedLinksService();
    if (users.error) {
      return throwError(
        "adminPanel-usersController-getSharedLinks",
        "Error: " + users.error,
        500,
        res,
      );
    }
    return res.status(200).json(users.data);
  } catch (error) {
    return throwError(
      "adminPanel-usersController-getSharedLinks",
      "Error: " + error,
      500,
      res,
    );
  }
}
