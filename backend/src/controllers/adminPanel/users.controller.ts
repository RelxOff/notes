import type { Request, Response } from "express";
import { throwError } from "../../middlewares/errorHandler.middleware.js";
import { validate as isValidUUID } from "uuid";
import { user } from "../../services/adminPanel/users.service.js";

export const userController = {
  async getAll(req: Request, res: Response) {
    try {
      const users = await user.getAll();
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
  },
  async delete(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      if (!isValidUUID(id)) throw new Error("id is not a uuid");

      if (await user.isAdmin(id)) throw new Error("user is admin");

      const deleteResult = await user.delete(id);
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
  },
  async changeRole(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      if (!isValidUUID(id)) throw new Error("id is not a uuid");
      const role = req.body.role;
      const roles = ["edit", "view"];
      if (!roles.includes(role)) throw new Error(`role isnt a valid role`);
      const newUser = await user.changeRole(id, role);
      if (newUser.error) {
        return throwError(
          "adminPanel-usersController-changeUserRole",
          "Error: " + newUser.error,
          500,
          res,
        );
      }
      //return res.status(200).json(newUser.data); //! dont return because of hash password thing
      return res.status(200).json("successfully changed user role");
    } catch (error) {
      return throwError(
        "adminPanel-usersController-changeUserRole",
        "Error: " + error,
        500,
        res,
      );
    }
  },
};

/* export async function getUsersController(req: Request, res: Response) {
  try {
    const users = await user.getAll();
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

    if (await user.isAdmin(id)) throw new Error("user is admin");

    const deleteResult = await user.delete(id);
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

export async function changeUserRoleController(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    if (!isValidUUID(id)) throw new Error("id is not a uuid");
    const role = req.body.role;
    const roles = ["edit", "view"];
    if (!roles.includes(role)) throw new Error(`role isnt a valid role`);
    const newUser = await user.changeRole(id, role);
    if (newUser.error) {
      return throwError(
        "adminPanel-usersController-changeUserRole",
        "Error: " + newUser.error,
        500,
        res,
      );
    }
    //return res.status(200).json(newUser.data); //! dont return because of hash password thing
    return res.status(200).json("successfully changed user role");
  } catch (error) {
    return throwError(
      "adminPanel-usersController-changeUserRole",
      "Error: " + error,
      500,
      res,
    );
  }
} 
*/
