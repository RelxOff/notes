import type { Request, Response } from "express";
import { throwError } from "../../middlewares/errorHandler.middleware.js";
import { mdFile } from "../../services/md/file.service.js";
import DOMPurify from "isomorphic-dompurify";
import { MDschema } from "../../schema/md.schema.js";
import { ParentIdSchema, IdSchema } from "../../schema/other.schema.js";

export const mdFileController = {
  //! save content has a zod schema export/ move it to the schema folder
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
        throw new Error(`file name error: ${message}`);
      }
      const cleanName = fileCheck.data;

      const newFile = await mdFile.create(cleanName, validatedParentId);
      if (newFile.error) {
        return throwError(
          "md-fileController-createFile",
          "MD file error: " + newFile.error,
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

      const deletedFile = await mdFile.delete(validatedId);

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
        "MD file error: " + error,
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
        throw new Error(`file name error: ${message}`);
      }
      const cleanName = fileCheck.data;

      const renamedFile = await mdFile.rename(validatedId, cleanName);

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
        "MD file error: " + error,
        500,
        res,
      );
    }
  },
  async getContent(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const idCheck = IdSchema.safeParse(id);
      if (!idCheck.success) {
        const message = idCheck.error.issues[0]?.message ?? "invalid uuid";
        throw new Error(`uuid error: ${message}`);
      }
      const validatedId = idCheck.data;

      const fileContent = await mdFile.getContent(validatedId);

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
        "MD file error: " + error,
        500,
        res,
      );
    }
  },
  async saveContent(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const newContent = req.body;

      const idCheck = IdSchema.safeParse(id);
      if (!idCheck.success) {
        const message = idCheck.error.issues[0]?.message ?? "invalid uuid";
        throw new Error(`uuid error: ${message}`);
      }
      const validatedId = idCheck.data;

      const newContentZ = MDschema.shape.fileContent.safeParse(newContent);
      if (!newContentZ.success) {
        const message =
          newContentZ.error.issues[0]?.message ?? "invalid file content";
        throw new Error(`file content error: ${message}`);
      }
      const cleanNewContent = newContentZ.data;
      let sanitizedContent: string | null = null;
      if (cleanNewContent !== null) {
        // prevents XSS (removes malicious HTML and JavaScript)
        sanitizedContent = DOMPurify.sanitize(cleanNewContent); //! check if good
      }

      const newFileContent = await mdFile.saveContent(
        validatedId,
        sanitizedContent,
      );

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
  },
  async download(req: Request, res: Response) {
    try {
      const id = req.params.id as string;

      const idCheck = IdSchema.safeParse(id);
      if (!idCheck.success) {
        const message = idCheck.error.issues[0]?.message ?? "invalid uuid";
        throw new Error(`uuid error: ${message}`);
      }
      const validatedId = idCheck.data;

      const result = await mdFile.download(validatedId);

      if (result.error) throw new Error("md file download failed");
      return res.status(200).json(result.data);
    } catch (error) {
      return throwError(
        "md-fileController-downloadFile",
        "MD file error: " + error,
        500,
        res,
      );
    }
  },
};
/* 
export async function createFile(req: Request, res: Response) {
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
      throw new Error(`file name error: ${message}`);
    }
    const cleanName = fileCheck.data;

    const newFile = await mdFile.create(cleanName, validatedParentId);
    if (newFile.error) {
      return throwError(
        "md-fileController-createFile",
        "MD file error: " + newFile.error,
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

    const idCheck = IdSchema.safeParse(id);
    if (!idCheck.success) {
      const message = idCheck.error.issues[0]?.message ?? "invalid uuid";
      throw new Error(`uuid error: ${message}`);
    }
    const validatedId = idCheck.data;

    const deletedFile = await mdFile.delete(validatedId);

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
      "MD file error: " + error,
      500,
      res,
    );
  }
}
export async function renameFile(req: Request, res: Response) {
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
      throw new Error(`file name error: ${message}`);
    }
    const cleanName = fileCheck.data;

    const renamedFile = await mdFile.rename(validatedId, cleanName);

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
      "MD file error: " + error,
      500,
      res,
    );
  }
}

export async function getFileContent(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    const idCheck = IdSchema.safeParse(id);
    if (!idCheck.success) {
      const message = idCheck.error.issues[0]?.message ?? "invalid uuid";
      throw new Error(`uuid error: ${message}`);
    }
    const validatedId = idCheck.data;

    const fileContent = await mdFile.getContent(validatedId);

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
      "MD file error: " + error,
      500,
      res,
    );
  }
}
export async function saveFileContent(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    const newContent = req.body;

    const idCheck = IdSchema.safeParse(id);
    if (!idCheck.success) {
      const message = idCheck.error.issues[0]?.message ?? "invalid uuid";
      throw new Error(`uuid error: ${message}`);
    }
    const validatedId = idCheck.data;

    const MarkdownSchema = z
      .string()
      .min(0) // allow empty strings
      .max(50000) // prevent memory exhaustion (
      .nullable(); // allow null

    const newContentZ = MarkdownSchema.safeParse(newContent);
    if (!newContentZ.success) {
      return res.status(400).json({ error: "invalid input content" });
    }
    const cleanNewContent = newContentZ.data;
    let sanitizedContent: string | null = null;
    if (cleanNewContent !== null) {
      sanitizedContent = DOMPurify.sanitize(cleanNewContent); //! check if good
    }
    const newFileContent = await mdFile.saveContent(
      validatedId,
      sanitizedContent,
    );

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

    const idCheck = IdSchema.safeParse(id);
    if (!idCheck.success) {
      const message = idCheck.error.issues[0]?.message ?? "invalid uuid";
      throw new Error(`uuid error: ${message}`);
    }
    const validatedId = idCheck.data;

    const result = await mdFile.download(validatedId);

    if (result.error) throw new Error("md file download failed");
    return res.status(200).json(result.data);
  } catch (error) {
    return throwError(
      "md-fileController-downloadFile",
      "MD file error: " + error,
      500,
      res,
    );
  }
}
*/
