import type { Request, Response } from "express";
import { throwError } from "../../middlewares/errorHandler.middleware.js";
import { fmData } from "../../services/fm/other.service.js";

export const fmDataController = {
  async getAll(req: Request, res: Response) {
    try {
      const data = await fmData.getAll();
      if (data.error) {
        return throwError(
          "otherController-getAllData",
          "couldnt get all data: " + data.error,
          500,
          res,
        );
      }
      return res.status(200).json(data);
    } catch (error) {
      return throwError(
        "otherController-getAllData",
        "couldnt get all data: " + error,
        500,
        res,
      );
    }
  },
  async getAllInFolder(req: Request, res: Response) {
    try {
      const data = await fmData.getAll();
      if (data.error) {
        return throwError(
          "otherController-getAllData",
          "couldnt get all data: " + data.error,
          500,
          res,
        );
      }
      return res.status(200).json(data);
    } catch (error) {
      return throwError(
        "otherController-getAllData",
        "couldnt get all data: " + error,
        500,
        res,
      );
    }
  },
  // todo upadte req format
  /*{ 
  ids: 
    [
      "/Code/file1",
      "/Code/file2",
    ]
  }*/
  async deleteAny(req: Request, res: Response) {
    try {
      const fileIds: string[] = req.body.fileIds;
      const folderIds: string[] = req.body.folderIds;
      if (!Array.isArray(fileIds) || !Array.isArray(folderIds)) {
        return throwError(
          "fileController-deleteFile",
          "No IDs provided",
          400,
          res,
        );
      }
      const deleteAnyResult = await fmData.deleteAny(fileIds, folderIds);
      if (deleteAnyResult.error) {
        throwError(
          "otherController-deleteAny",
          "couldnt delete data: " + deleteAnyResult.error,
          deleteAnyResult.status,
          res,
        );
      }
      return res.status(deleteAnyResult.status).json(deleteAnyResult.data);
    } catch (error) {
      return throwError(
        "otherController-deleteAny",
        "couldnt delete data: " + error,
        500,
        res,
      );
    }
  },
  async move(req: Request, res: Response) {
    try {
      const target = req.body.target;
      const data = req.body.data;
      const moveResult = await fmData.move(data, target);
      return res.status(moveResult.status).json(moveResult.data);
    } catch (error) {
      return throwError(
        "otherController-moveData",
        "couldnt move data:" + error,
        500,
        res,
      );
    }
  },
  async getStorageMetadata(req: Request, res: Response) {
    try {
      const result = await fmData.getStorageMetadata();
      return res.status(result.status).json(result.data);
    } catch (error) {
      return throwError(
        "otherController-getStorageMetadata",
        "couldnt get storage metadata: " + error,
        500,
        res,
      );
    }
  },
  async getFolderInfo(req: Request, res: Response) {
    try {
      const id = (req.params.id as string) || null;
      const folderInfoResult = await fmData.getFolderInfo(id);
      return res.status(200).json(folderInfoResult);
    } catch (error) {
      return throwError(
        "otherController-getFolderInfo",
        "couldnt get folder info: " + error,
        500,
        res,
      );
    }
  },
  async download(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const downloadResult = await fmData.download(id);
      return res.status(downloadResult.status).json(downloadResult.data);
    } catch (error) {
      return throwError(
        "otherController-downloadData",
        "couldnt download data: " + error,
        500,
        res,
      );
    }
  },
  // todo create PUT Method controller (copy, move)
  // todo id as parameter and operation and name in payload
  // for rename req ist like this:
  /*{ 
  	operation: "rename",
  	name: "New name"  
  }*/

  // for copy and move req is like this:
  /*{
  	operation: "move",
  	target: "/Code",
  	ids: ["/Music", "/Cards"] 
  }*/
  async copy(req: Request, res: Response) {
    try {
      const target = req.body.target;
      const data = req.body.data;
      // todo check target if null
      const copyResult = await fmData.copy(target, data);
      return res.status(copyResult.status).json(copyResult.data); // idk what to return bc root files easy but only root folders idk
    } catch (error) {
      return throwError(
        "otherController-copyData",
        "couldnt copy data: " + error,
        500,
        res,
      );
    }
  },
  // checks if a var isnt "", null or undefined then false but if 0 or isnt empty then true
  //const exists = myVar !== "" && myVar != null;
};
/* 
export async function getAllData(req: Request, res: Response) {
  try {
    const data = await fmData.getAll();
    if (data.error) {
      return throwError(
        "otherController-getAllData",
        "couldnt get all data: " + data.error,
        500,
        res,
      );
    }
    return res.status(200).json(data);
  } catch (error) {
    return throwError(
      "otherController-getAllData",
      "couldnt get all data: " + error,
      500,
      res,
    );
  }
}
export async function getAllDataInFolder(req: Request, res: Response) {
  try {
    console.log("get all data in parent folder");
    const parentFolderId = (req.params.path as string[]) || null;
    const allData = await fmData.getAllInFolder(parentFolderId);
    if (allData.error) {
      throwError(
        "otherController-getAllDataInFolder",
        "couldnt get all data! " + allData.error,
        allData.status,
        res,
      );
    }
    return res.status(allData.status).json(allData.data);
  } catch (error) {
    return throwError(
      "otherController-getAllDataInFolder",
      "couldnt get data in folder: " + error,
      500,
      res,
    );
  }
}
// todo upadte req format
// {
//   ids:
//   [
//     "/Code/file1",
//     "/Code/file2",
//   ]
// }
export async function deleteAny(req: Request, res: Response) {
  try {
    const fileIds: string[] = req.body.fileIds;
    const folderIds: string[] = req.body.folderIds;
    if (!Array.isArray(fileIds) || !Array.isArray(folderIds)) {
      return throwError(
        "fileController-deleteFile",
        "No IDs provided",
        400,
        res,
      );
    }
    const deleteAnyResult = await fmData.deleteAny(fileIds, folderIds);
    if (deleteAnyResult.error) {
      throwError(
        "otherController-deleteAny",
        "couldnt delete data: " + deleteAnyResult.error,
        deleteAnyResult.status,
        res,
      );
    }
    return res.status(deleteAnyResult.status).json(deleteAnyResult.data);
  } catch (error) {
    return throwError(
      "otherController-deleteAny",
      "couldnt delete data: " + error,
      500,
      res,
    );
  }
}

export async function moveData(req: Request, res: Response) {
  try {
    const target = req.body.target;
    const data = req.body.data;
    const moveResult = await fmData.move(data, target);
    return res.status(moveResult.status).json(moveResult.data);
  } catch (error) {
    return throwError(
      "otherController-moveData",
      "couldnt move data:" + error,
      500,
      res,
    );
  }
}

export async function getStorageMetadata(req: Request, res: Response) {
  try {
    const result = await fmData.getStorageMetadata();
    return res.status(result.status).json(result.data);
  } catch (error) {
    return throwError(
      "otherController-getStorageMetadata",
      "couldnt get storage metadata: " + error,
      500,
      res,
    );
  }
}

export async function getFolderInfo(req: Request, res: Response) {
  try {
    const id = (req.params.id as string) || null;
    const folderInfoResult = await fmData.getFolderInfo(id);
    return res.status(200).json(folderInfoResult);
  } catch (error) {
    return throwError(
      "otherController-getFolderInfo",
      "couldnt get folder info: " + error,
      500,
      res,
    );
  }
}

export async function downloadData(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    const downloadResult = await fmData.download(id);
    return res.status(downloadResult.status).json(downloadResult.data);
  } catch (error) {
    return throwError(
      "otherController-downloadData",
      "couldnt download data: " + error,
      500,
      res,
    );
  }
}

// todo create PUT Method controller (copy, move)
// todo id as parameter and operation and name in payload
// for rename req ist like this:
// {
// 	operation: "rename",
// 	name: "New name"
// }

// for copy and move req is like this:
// {
// 	operation: "move",
// 	target: "/Code",
// 	ids: ["/Music", "/Cards"]
// }

export async function copyData(req: Request, res: Response) {
  try {
    const target = req.body.target;
    const data = req.body.data;
    // todo check target if null
    const copyResult = await fmData.copy(target, data);
    return res.status(copyResult.status).json(copyResult.data); // idk what to return bc root files easy but only root folders idk
  } catch (error) {
    return throwError(
      "otherController-copyData",
      "couldnt copy data: " + error,
      500,
      res,
    );
  }
}

// checks if a var isnt "", null or undefined then false but if 0 or isnt empty then true
//const exists = myVar !== "" && myVar != null;
*/
