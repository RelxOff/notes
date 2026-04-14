import type { Request, Response } from "express";
import { throwError } from "../../middlewares/errorHandler.js";
import {
  deleteUserService,
  getUsersService,
} from "../../services/adminPanel/usersService.js";
import { validate as isValidUUID } from "uuid";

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

export async function deleteUserController(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    if (!isValidUUID(id)) throw new Error("id is not a uuid");

    const deleteResult = await deleteUserService(id);
    if (deleteResult.error) {
      return throwError(
        "adminPanel-usersController-deleteUser",
        "Error: " + deleteResult.error,
        500,
        res,
      );
    }
    return res.status(200).json(deleteResult.data);
  } catch (error) {
    return throwError(
      "adminPanel-usersController-deleteUser",
      "Error: " + error,
      500,
      res,
    );
  }
}
