import type { Request, Response } from "express";
import { throwError } from "../../middlewares/errorHandler.js";
import {
  createFileService,
  deleteFileService,
  downloadFileService,
  getFileContentService,
  renameFileService,
  saveFileContentService,
} from "../../services/md/fileService.js";
import { validate as isValidUUID } from "uuid";
import { z } from "zod";
import DOMPurify from "isomorphic-dompurify";
import { MDschema } from "../../schema/mdSchema.js";

export async function createFile(req: Request, res: Response) {
  try {
    const name = req.body.name as string;
    const parentId = req.body.parentId as string | null;
    if (!isValidUUID(parentId)) {
      throw new Error(`parent uuid error: uuid is null or NOK`);
    }

    const fileCheck = MDschema.shape.name.safeParse(name);
    if (!fileCheck.success) {
      const message = fileCheck.error.issues[0]?.message ?? "invalid name";
      throw new Error(`file name error: ${message}`);
    }
    const cleanName = fileCheck.data;

    const newFile = await createFileService(cleanName, parentId);
    if (newFile.error) {
      return throwError(
        "md-fileController-createFile",
        "couldnt create MD file: " + newFile.error,
        500,
        res,
      );
    }
    return res.status(200).json(newFile.data);
  } catch (error) {
    return throwError(
      "md-fileController-createFile",
      "MD file error: " + error,
      500,
      res,
    );
  }
}
export async function deleteFile(req: Request, res: Response) {
  try {
    const id = req.params.id as string;

    if (id.startsWith(":") || id === null)
      throw new Error("id null or wrong domain input format");
    if (!isValidUUID(id)) throw new Error("id is not a uuid");

    const deletedFile = await deleteFileService(id);

    if (!deletedFile.data && deletedFile.status === 200) {
      return res.status(200).json("no data deleted");
    } else if (deletedFile.error) {
      return throwError(
        "md-fileController-deleteFile",
        "couldnt delete MD file: " + deletedFile.error,
        500,
        res,
      );
    }
    return res.status(200).json(deletedFile.data);
  } catch (error) {
    return throwError(
      "md-fileController-deleteFile",
      "couldnt delete MD file: " + error,
      500,
      res,
    );
  }
}
export async function renameFile(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    const newName = req.body.newName as string;

    if (id.startsWith(":") || id === null)
      throw new Error("id null or wrong domain input format");
    if (!isValidUUID(id)) throw new Error("id is not a uuid");

    const fileCheck = MDschema.shape.name.safeParse(newName);
    if (!fileCheck.success) {
      const message = fileCheck.error.issues[0]?.message ?? "invalid name";
      throw new Error(`file name error: ${message}`);
    }
    const cleanName = fileCheck.data;

    const renamedFile = await renameFileService(id, cleanName);
    if (renamedFile.error) {
      return throwError(
        "md-fileController-renameFile",
        "couldnt rename MD file: " + renamedFile.error,
        500,
        res,
      );
    }
    return res.status(200).json(renamedFile.data);
  } catch (error) {
    return throwError(
      "md-fileController-renameFile",
      "couldnt rename MD file: " + error,
      500,
      res,
    );
  }
}

export async function getFileContent(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    if (id.startsWith(":") || id === null)
      throw new Error("id null or wrong domain input format");
    if (!isValidUUID(id)) throw new Error("id is not a uuid");
    const fileContent = await getFileContentService(id);
    if (fileContent.error) {
      return throwError(
        "md-fileController-renameFile",
        "couldnt get MD file content: " + fileContent.error,
        500,
        res,
      );
    }
    return res
      .status(200)
      .setHeader("Content-Type", "text/plain")
      .send(fileContent.data);
  } catch (error) {
    return throwError(
      "md-fileController-getFileContent",
      "couldnt get MD file content: " + error,
      500,
      res,
    );
  }
}
export async function saveFileContent(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    if (id.startsWith(":") || id === null)
      throw new Error("id null or wrong domain input format");
    if (!isValidUUID(id)) throw new Error("id is not a uuid");

    const MarkdownSchema = z
      .string()
      .min(0) // allow empty strings
      .max(50000) // prevent memory exhaustion (
      .nullable(); // allow null

    const newContentZ = MarkdownSchema.safeParse(req.body);
    if (!newContentZ.success) {
      return res.status(400).json({ error: "invalid input content" });
    }
    const newContent = newContentZ.data;
    //?  does it make sense you need to be able to save even nothing
    // if (!newContent) return res.status(204).send("no content to update!");
    let sanitizedContent: string | null = null;
    if (newContent !== null) {
      sanitizedContent = DOMPurify.sanitize(newContent); //! check if good
    }
    const newFileContent = await saveFileContentService(id, sanitizedContent);
    if (newFileContent.error) {
      return res.status(500).send("file save failed/ error");
    }
    return res.status(200).send("file updated successfully! :)");
  } catch (error) {
    return res
      .status(500)
      .send(
        "md-fileController-saveFileContent | couldnt save MD file content: " +
          error,
      );
  }
}

export async function downloadFile(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    if (id.startsWith(":") || id === null)
      throw new Error("id null or wrong domain input format");
    if (!isValidUUID(id)) throw new Error("id is not a uuid");
    const result = await downloadFileService(id);
    if (result.error) throw new Error("md file download failed");
    return res.status(200).json(result.data);
  } catch (error) {
    return throwError(
      "md-fileController-getFileContent",
      "couldnt get MD file content: " + error,
      500,
      res,
    );
  }
}
