import { type Request, type Response } from "express";
import { fmFolder } from "../../services/fm/folder.service.js";
import { throwError } from "../../middlewares/errorHandler.middleware.js";
import { isValidItemName } from "../../utils/itemName.util.js";

export const fmFolderController = {
  async create(req: Request, res: Response) {
    try {
      const payload = req.body;
      if (
        !("name" in payload) ||
        !("parent" in payload) ||
        !("date" in payload)
      ) {
        return throwError(
          "fileController-createFile",
          "data in the body is missing or wrong",
          400,
          res,
        );
      }
      const name = req.body.name;
      const parent = req.body.parent;
      const date = req.body.date;
      if (!isValidItemName(name)) {
        return {
          error: "name is illegal",
          status: 409,
        };
      }
      const newFolder = await fmFolder.create(name, parent || null, date);
      if (newFolder.error) {
        return throwError(
          "folderController-createFolder",
          "Error creating folder: " + newFolder.error,
          newFolder.status,
          res,
        );
      } else if (!newFolder.error) {
        return res.status(newFolder.status).json(newFolder.data);
      }
      return res.status(500).json(newFolder.error);
    } catch (error) {
      return throwError(
        "folderController-createFolder",
        "couldnt create folder " + error,
        500,
        res,
      );
    }
  },
  async rename(req: Request, res: Response) {
    try {
      const id = req.body.id;
      const newName = req.body.newName;
      const parentFolderId = req.body.parentFolderId;
      if (!isValidItemName(newName)) {
        return {
          error: "name is illegal",
          status: 409,
        };
      }
      const serviceResult = await fmFolder.rename(id, newName, parentFolderId);
      if (serviceResult.error) {
        return throwError(
          "folderController-renameFolder",
          "Error renaming folder: " + serviceResult.error,
          serviceResult.status,
          res,
        );
      }
      return res.status(serviceResult.status).json(serviceResult.data);
    } catch (error) {
      return throwError(
        "folderController-renameFolder",
        "couldnt rename folder " + error,
        500,
        res,
      );
    }
  },
};
/* 
export async function createFolder(req: Request, res: Response) {
  try {
    const payload = req.body;
    if (
      !("name" in payload) ||
      !("parent" in payload) ||
      !("date" in payload)
    ) {
      return throwError(
        "fileController-createFile",
        "data in the body is missing or wrong",
        400,
        res,
      );
    }
    const name = req.body.name;
    const parent = req.body.parent;
    const date = req.body.date;
    if (!isValidItemName(name)) {
      return {
        error: "name is illegal",
        status: 409,
      };
    }
    const newFolder = await fmFolder.create(name, parent || null, date);
    if (newFolder.error) {
      return throwError(
        "folderController-createFolder",
        "Error creating folder: " + newFolder.error,
        newFolder.status,
        res,
      );
    } else if (!newFolder.error) {
      return res.status(newFolder.status).json(newFolder.data);
    }
    return res.status(500).json(newFolder.error);
  } catch (error) {
    return throwError(
      "folderController-createFolder",
      "couldnt create folder " + error,
      500,
      res,
    );
  }
}

export async function renameFolder(req: Request, res: Response) {
  try {
    const id = req.body.id;
    const newName = req.body.newName;
    const parentFolderId = req.body.parentFolderId;
    if (!isValidItemName(newName)) {
      return {
        error: "name is illegal",
        status: 409,
      };
    }
    const serviceResult = await fmFolder.rename(id, newName, parentFolderId);
    if (serviceResult.error) {
      return throwError(
        "folderController-renameFolder",
        "Error renaming folder: " + serviceResult.error,
        serviceResult.status,
        res,
      );
    }
    return res.status(serviceResult.status).json(serviceResult.data);
  } catch (error) {
    return throwError(
      "folderController-renameFolder",
      "couldnt rename folder " + error,
      500,
      res,
    );
  }
}
 */
