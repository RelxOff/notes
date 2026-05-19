import type { Request, Response } from "express";
import { throwError } from "../../middlewares/errorHandler.middleware.js";
import { mdFolder } from "../../services/md/folder.service.js";
import { MDschema } from "../../schema/md.schema.js";
import { ParentIdSchema, IdSchema } from "../../schema/other.schema.js";

export const mdFolderController = {
  async create(req: Request, res: Response) {
    try {
      const name = req.body.name as string;
      const parentId = req.body.parentId as string | null;

      const parentIdCheck = ParentIdSchema.safeParse(parentId);
      if (!parentIdCheck.success) {
        const message =
          parentIdCheck.error.issues[0]?.message ?? "invalid uuid";
        throw new Error(`parent uuid error: ${message}`);
      }
      const validatedParentId = parentIdCheck.data;

      const fileCheck = MDschema.shape.name.safeParse(name);
      if (!fileCheck.success) {
        const message = fileCheck.error.issues[0]?.message ?? "invalid name";
        throw new Error(`folder name error: ${message}`);
      }
      const cleanName = fileCheck.data;

      const newFolder = await mdFolder.create(cleanName, validatedParentId);
      if (newFolder.error) {
        return throwError(
          "md-folderController-createFolder",
          "couldnt create MD folder: " + newFolder.error,
          500,
          res,
        );
      }
      return res.status(200).json(newFolder.data);
    } catch (error) {
      return throwError(
        "md-folderController-createFolder",
        "MD folder error: " + error,
        500,
        res,
      );
    }
  },
  async delete(req: Request, res: Response) {
    try {
      const id = req.params.id as string;

      const idCheck = IdSchema.safeParse(id);
      if (!idCheck.success) {
        const message = idCheck.error.issues[0]?.message ?? "invalid uuid";
        throw new Error(`uuid error: ${message}`);
      }
      const validatedId = idCheck.data;

      const deletedFolder = await mdFolder.delete(validatedId);

      if (!deletedFolder.data && deletedFolder.status === 200) {
        return res.status(200).json("no data deleted");
      } else if (deletedFolder.error) {
        return throwError(
          "md-folderController-deleteFolder",
          "couldnt delete MD folder: " + deletedFolder.error,
          500,
          res,
        );
      }
      return res.status(200).json(deletedFolder.data);
    } catch (error) {
      return throwError(
        "md-folderController-deleteFolder",
        "MD folder error: " + error,
        500,
        res,
      );
    }
  },
  async rename(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const newName = req.body.newName as string;

      const idCheck = IdSchema.safeParse(id);
      if (!idCheck.success) {
        const message = idCheck.error.issues[0]?.message ?? "invalid uuid";
        throw new Error(`uuid error: ${message}`);
      }
      const validatedId = idCheck.data;

      const fileCheck = MDschema.shape.name.safeParse(newName);
      if (!fileCheck.success) {
        const message = fileCheck.error.issues[0]?.message ?? "invalid name";
        throw new Error(`folder name error: ${message}`);
      }
      const cleanName = fileCheck.data;

      const renamedFolder = await mdFolder.rename(validatedId, cleanName);
      if (renamedFolder.error) {
        return throwError(
          "md-folderController-renameFolder",
          "couldnt rename MD folder: " + renamedFolder.error,
          500,
          res,
        );
      }
      return res.status(200).json(renamedFolder.data);
    } catch (error) {
      return throwError(
        "md-folderController-renameFolder",
        "MD folder error: " + error,
        500,
        res,
      );
    }
  },
};
/* 
export async function createFolder(req: Request, res: Response) {
  try {
    const name = req.body.name as string;
    const parentId = req.body.parentId as string | null;

    const parentIdCheck = ParentIdSchema.safeParse(parentId);
    if (!parentIdCheck.success) {
      const message = parentIdCheck.error.issues[0]?.message ?? "invalid uuid";
      throw new Error(`parent uuid error: ${message}`);
    }
    const validatedParentId = parentIdCheck.data;

    const fileCheck = MDschema.shape.name.safeParse(name);
    if (!fileCheck.success) {
      const message = fileCheck.error.issues[0]?.message ?? "invalid name";
      throw new Error(`folder name error: ${message}`);
    }
    const cleanName = fileCheck.data;

    const newFolder = await mdFolder.create(cleanName, validatedParentId);
    if (newFolder.error) {
      return throwError(
        "md-folderController-createFolder",
        "couldnt create MD folder: " + newFolder.error,
        500,
        res,
      );
    }
    return res.status(200).json(newFolder.data);
  } catch (error) {
    return throwError(
      "md-folderController-createFolder",
      "MD folder error: " + error,
      500,
      res,
    );
  }
}
export async function deleteFolder(req: Request, res: Response) {
  try {
    const id = req.params.id as string;

    const idCheck = IdSchema.safeParse(id);
    if (!idCheck.success) {
      const message = idCheck.error.issues[0]?.message ?? "invalid uuid";
      throw new Error(`uuid error: ${message}`);
    }
    const validatedId = idCheck.data;

    const deletedFolder = await mdFolder.delete(validatedId);

    if (!deletedFolder.data && deletedFolder.status === 200) {
      return res.status(200).json("no data deleted");
    } else if (deletedFolder.error) {
      return throwError(
        "md-folderController-deleteFolder",
        "couldnt delete MD folder: " + deletedFolder.error,
        500,
        res,
      );
    }
    return res.status(200).json(deletedFolder.data);
  } catch (error) {
    return throwError(
      "md-folderController-deleteFolder",
      "MD folder error: " + error,
      500,
      res,
    );
  }
}
export async function renameFolder(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    const newName = req.body.newName as string;

    const idCheck = IdSchema.safeParse(id);
    if (!idCheck.success) {
      const message = idCheck.error.issues[0]?.message ?? "invalid uuid";
      throw new Error(`uuid error: ${message}`);
    }
    const validatedId = idCheck.data;

    const fileCheck = MDschema.shape.name.safeParse(newName);
    if (!fileCheck.success) {
      const message = fileCheck.error.issues[0]?.message ?? "invalid name";
      throw new Error(`folder name error: ${message}`);
    }
    const cleanName = fileCheck.data;

    const renamedFolder = await mdFolder.rename(validatedId, cleanName);
    if (renamedFolder.error) {
      return throwError(
        "md-folderController-renameFolder",
        "couldnt rename MD folder: " + renamedFolder.error,
        500,
        res,
      );
    }
    return res.status(200).json(renamedFolder.data);
  } catch (error) {
    return throwError(
      "md-folderController-renameFolder",
      "MD folder error: " + error,
      500,
      res,
    );
  }
}
 */
