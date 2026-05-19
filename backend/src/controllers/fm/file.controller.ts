import type { Request, Response } from "express";
import { throwError } from "../../middlewares/errorHandler.middleware.js";
import { fmFile } from "../../services/fm/file.service.js";
import { removeLastExtension } from "../../utils/fileName.util.js";
import { isValidItemName } from "../../utils/itemName.util.js";
import { ParentIdSchema, IdSchema } from "../../schema/other.schema.js";
import { FileNameSchema } from "../../schema/fm.schema.js";

//todo (rename) need to find out what the parent folder is (in backend) less user input = more secure (check if possible to do in backend)

export const fmFileController = {
  // todo update req format id is in path (parameter) name and type is payload (mimetype get based on name bc name always with .txt )
  /*{ payload example dont forget parameter 
  name: "New name",
  type: "file"
}*/
  // input ist name (with type extension(.txt), type, date and parent)
  async create(req: Request, res: Response) {
    try {
      const nameWithExt = req.body.name;
      const parentFolder = req.body.parent;
      const date = req.body.date;
      if (!isValidItemName(nameWithExt)) {
        return {
          error: "name is illegal",
          status: 409,
        };
      }
      const newFile = await fmFile.create(
        nameWithExt,
        parentFolder || null,
        date,
      );
      // validate input
      if (newFile.error) {
        return throwError(
          "fileController-createFile",
          "couldnt create file!" + newFile.error,
          newFile.status,
          res,
        );
      } else if (!newFile.error) {
        return res.status(newFile.status).json(newFile.data);
      }
      return res.status(500).json(newFile.error);
    } catch (error) {
      return throwError(
        "fileController-createFile",
        "couldnt create file " + error,
        500,
        res,
      );
    }
  },
  //! dont get parent folder id from the user get it in the backend
  async rename(req: Request, res: Response) {
    try {
      // -------------- validate file uuid --------------
      const id = req.body.id;
      const idCheck = IdSchema.safeParse(id);
      if (!idCheck.success) {
        const message = idCheck.error.issues[0]?.message ?? "invalid uuid";
        throw new Error(`uuid error: ${message}`);
      }
      const validatedId = idCheck.data;

      // -------------- validate parent id of file --------------
      const parentId = req.body.parentFolderId;
      const parentIdCheck = ParentIdSchema.safeParse(parentId);
      if (!parentIdCheck.success) {
        const message =
          parentIdCheck.error.issues[0]?.message ?? "invalid uuid";
        throw new Error(`parent uuid error: ${message}`);
      }
      const validatedParentId = parentIdCheck.data;

      // -------------- validate file name --------------
      const newNameWithExt = req.body.newNameWithExt;
      const fileNameCheck = FileNameSchema.safeParse(newNameWithExt);
      if (!fileNameCheck.success) {
        const message =
          fileNameCheck.error.issues[0]?.message ?? "invalid file name";
        throw new Error(`file name error: ${message}`);
      }
      const validatedFileName = fileNameCheck.data;

      const renamedFile = await fmFile.rename(
        validatedId,
        validatedFileName,
        validatedParentId,
      );
      if (renamedFile.error) {
        throw new Error(`file rename function error: ${renamedFile.error}`);
      }

      return res.status(renamedFile.status).json(renamedFile.data);
    } catch (error) {
      return throwError(
        "fm-fileController-renameFile",
        "rename file error:" + error,
        500,
        res,
      );
    }
  },
  // todo update req format id in path (parameter) file(binary) and name are in payload
  // example idk what this is and idk what is meant with this "If you want to upload multiple files simultaneously, they will be sent one file per request."
  /*------WebKitFormBoundarylGvmmaWylhmBcS80
    Content-Disposition: form-data; name="file"; filename="original-5033763-2.jpg"
    Content-Type: image/jpeg
    ------WebKitFormBoundarylGvmmaWylhmBcS80*/
  async uploadMultiple(req: Request, res: Response) {
    try {
      // data from body is string when sent from frontend as form-data so convert it to json
      const files = req.files as Express.Multer.File[];
      for (const file of files) {
        const name = removeLastExtension(file.originalname);
        if (!isValidItemName(name)) {
          return throwError(
            "fileController-uploadFile",
            "name validation failed",
            500,
            res,
          );
        }
      }

      let parentFolder = req.body.parentFolder; //? test if i can add : string | null but it works as it should its only for reading purposes
      if (
        parentFolder === "null" ||
        parentFolder === "undefined" ||
        parentFolder === ""
      ) {
        parentFolder = null;
      }
      if (!req.files || files.length === 0) {
        return throwError(
          "fileController-uploadFile",
          "No file uploaded",
          500,
          res,
        );
      }
      const uploadedFile = await fmFile.uploadMultiple(files, parentFolder);
      console.log(uploadedFile.error);
      if (uploadedFile.error) {
        return throwError(
          "fileController-uploadFile",
          "couldnt upload file " + uploadedFile.error,
          uploadedFile.status,
          res,
        );
      }

      return res
        .status(uploadedFile.status)
        .json({ message: "File uploaded successfully!" });
    } catch (error) {
      return throwError(
        "fileController-uploadFile",
        "couldnt upload file " + error,
        500,
        res,
      );
    }
  },
};

// need to find out what the parent folder is (in backend) less user input = more secure (check if possible to do in backend)

/* // todo update req format id is in path (parameter) name and type is payload (mimetype get based on name bc name always with .txt )
// { payload example dont forget parameter
//   name: "New name",
//   type: "file"
// }
// input ist name (with type extension(.txt), type, date and parent)
export async function createFile(req: Request, res: Response) {
  try {
    const nameWithExt = req.body.name;
    const parentFolder = req.body.parent;
    const date = req.body.date;
    if (!isValidItemName(nameWithExt)) {
      return {
        error: "name is illegal",
        status: 409,
      };
    }
    const newFile = await fmFile.create(
      nameWithExt,
      parentFolder || null,
      date,
    );
    // validate input
    if (newFile.error) {
      return throwError(
        "fileController-createFile",
        "couldnt create file!" + newFile.error,
        newFile.status,
        res,
      );
    } else if (!newFile.error) {
      return res.status(newFile.status).json(newFile.data);
    }
    return res.status(500).json(newFile.error);
  } catch (error) {
    return throwError(
      "fileController-createFile",
      "couldnt create file " + error,
      500,
      res,
    );
  }
}

export async function renameFile(req: Request, res: Response) {
  try {
    // -------------- validate file uuid --------------
    const id = req.body.id;
    const idCheck = IdSchema.safeParse(id);
    if (!idCheck.success) {
      const message = idCheck.error.issues[0]?.message ?? "invalid uuid";
      throw new Error(`uuid error: ${message}`);
    }
    const validatedId = idCheck.data;

    // -------------- validate parent id of file --------------
    const parentId = req.body.parentFolderId;
    const parentIdCheck = ParentIdSchema.safeParse(parentId);
    if (!parentIdCheck.success) {
      const message = parentIdCheck.error.issues[0]?.message ?? "invalid uuid";
      throw new Error(`parent uuid error: ${message}`);
    }
    const validatedParentId = parentIdCheck.data;

    // -------------- validate file name --------------
    const newNameWithExt = req.body.newNameWithExt;
    const fileNameCheck = FileNameSchema.safeParse(newNameWithExt);
    if (!fileNameCheck.success) {
      const message =
        fileNameCheck.error.issues[0]?.message ?? "invalid file name";
      throw new Error(`file name error: ${message}`);
    }
    const validatedFileName = fileNameCheck.data;

    const renamedFile = await fmFile.rename(
      validatedId,
      validatedFileName,
      validatedParentId,
    );
    if (renamedFile.error) {
      throw new Error(`file rename function error: ${renamedFile.error}`);
    }

    return res.status(renamedFile.status).json(renamedFile.data);
  } catch (error) {
    return throwError(
      "fm-fileController-renameFile",
      "rename file error:" + error,
      500,
      res,
    );
  }
}
// todo update req format id in path (parameter) file(binary) and name are in payload
// example idk what this is and idk what is meant with this "If you want to upload multiple files simultaneously, they will be sent one file per request."
// ------WebKitFormBoundarylGvmmaWylhmBcS80
// Content-Disposition: form-data; name="file"; filename="original-5033763-2.jpg"
// Content-Type: image/jpeg
// ------WebKitFormBoundarylGvmmaWylhmBcS80
export async function uploadMultipleFiles(req: Request, res: Response) {
  try {
    // data from body is string when sent from frontend as form-data so convert it to json
    const files = req.files as Express.Multer.File[];
    for (const file of files) {
      const name = removeLastExtension(file.originalname);
      if (!isValidItemName(name)) {
        return throwError(
          "fileController-uploadFile",
          "name validation failed",
          500,
          res,
        );
      }
    }

    let parentFolder = req.body.parentFolder; //? test if i can add : string | null but it works as it should its only for reading purposes
    if (
      parentFolder === "null" ||
      parentFolder === "undefined" ||
      parentFolder === ""
    ) {
      parentFolder = null;
    }
    if (!req.files || files.length === 0) {
      return throwError(
        "fileController-uploadFile",
        "No file uploaded",
        500,
        res,
      );
    }
    const uploadedFile = await fmFile.uploadMultiple(files, parentFolder);
    console.log(uploadedFile.error);
    if (uploadedFile.error) {
      return throwError(
        "fileController-uploadFile",
        "couldnt upload file " + uploadedFile.error,
        uploadedFile.status,
        res,
      );
    }

    return res
      .status(uploadedFile.status)
      .json({ message: "File uploaded successfully!" });
  } catch (error) {
    return throwError(
      "fileController-uploadFile",
      "couldnt upload file " + error,
      500,
      res,
    );
  }
}
 */
