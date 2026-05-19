import type { Request, Response, NextFunction } from "express";
import { z, ZodError } from "zod";

export const validate = <T extends z.ZodSchema>(schema: T) => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        res
          .status(400)
          .json({ status: "validation_error", details: error.issues });
        return;
      }
      next(error);
    }
  };
};
