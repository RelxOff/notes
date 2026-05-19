import type { Request, Response, NextFunction } from "express";
import type { UpdateUserInput } from "../schema/test.schema.js";
import { UserService } from "../services/test.service.js";

export const UserController = {
  update: async (
    req: Request<object, object, UpdateUserInput>,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { userId, email } = req.body;
      const updatedUser = await UserService.updateEmail(userId, email);

      res.status(200).json({ status: "success", data: updatedUser });
    } catch (error) {
      next(error);
    }
  },
};
