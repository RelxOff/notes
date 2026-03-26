import type { Request, Response } from "express";
import { throwError } from "../../middlewares/errorHandler.js";
import {
  createFolderService,
  deleteFolderService,
  renameFolderService,
} from "../../services/md/folderService.js";
import { isValidItemName } from "../../services/fm/otherService.js";
import { validate as isValidUUID } from "uuid";

export async function createFolder(req: Request, res: Response) {
  try {
    const name = req.body.name as string;
    const parentId = req.body.parentId as string | null;
    if (!isValidItemName(name) || name === null) {
      return {
        data: null,
        error: "name is illegal",
        status: 409,
      };
    }
    const newFolder = await createFolderService(name, parentId);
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
      "couldnt create MD folder: " + error,
      500,
      res,
    );
  }
}
export async function deleteFolder(req: Request, res: Response) {
  try {
    const id = req.params.id as string;

    if (id.startsWith(":") || id === null)
      throw new Error("id null or wrong domain input format");
    if (!isValidUUID(id)) throw new Error("id is not a uuid");
    const deletedFolder = await deleteFolderService(id);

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
      "couldnt delete MD folder: " + error,
      500,
      res,
    );
  }
}
export async function renameFolder(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    const newName = req.body.newName as string;

    if (id.startsWith(":") || id === null)
      throw new Error("id null or wrong domain input format");
    if (!isValidUUID(id)) throw new Error("id is not a uuid");
    if (!isValidItemName(newName)) {
      return {
        data: null,
        error: "new name is illegal",
        status: 409,
      };
    }

    const renamedFolder = await renameFolderService(id, newName);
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
      "couldnt rename MD folder: " + error,
      500,
      res,
    );
  }
}
