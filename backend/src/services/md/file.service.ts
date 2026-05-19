import { supabase } from "../../index.js";
import crypto from "crypto";

export const mdFile = {
  async create(name: string, parentId: string | null) {
    try {
      const fileExists = await mdFile.checkExistence(name, parentId);
      const generatedFileId = crypto.randomUUID();
      if (fileExists.exists || fileExists.error) {
        return {
          // statement ? true : false
          error: fileExists.exists
            ? "file exist error" + fileExists.error
            : "file error" + fileExists.error,
          status: fileExists.status,
        };
      }
      const newFile = await supabase
        .from("md_files")
        .insert([
          {
            id: generatedFileId,
            name: name,
            parent_folder: parentId,
            status: "pending",
          },
        ]) //idk about date (updated and created) is it default in supabase if not need to look out for so Format is timestampz
        .select();
      if (newFile.error) {
        return {
          error: "couldnt create MD file in db" + newFile.error.message,
          status: 500,
        };
      }

      // const storagePath = `MD/${generatedFileId}.md`; //! because of legacy code/ an error i made at the begining
      const storagePath = `MD/${generatedFileId}`; //! test with .md if not good remove because i think .md is the name has is not the extension
      const mimeType = "text/markdown";
      const emptyBuffer = Buffer.alloc(0);

      if (!mimeType || !emptyBuffer) {
        return { error: "file mime type or emptybuffer error", status: 500 };
      }
      // upsert (false) gives back error if file already exists
      const fileStorage = await supabase.storage
        .from("FileStorage")
        .upload(storagePath, emptyBuffer, {
          contentType: mimeType,
          upsert: false,
        });
      if (fileStorage.error) {
        // this deletes the data set in db if storage upload is not ok
        try {
          const { error } = await supabase
            .from("md_files")
            .delete()
            .eq("id", generatedFileId);
          //.eq("status", "pending"); //! idk what to put i can remove this comment if i have a action in the db which does a cleanup every hour or something like that
          if (error) {
            return {
              error: fileStorage.error + " | " + error.message,
              status: 500,
            };
          }
        } catch (error) {
          return {
            error: "Error cleaning up pending files" + error,
            status: 500,
          };
        }
      }
      // update status to complete
      const updateFile = await supabase
        .from("md_files")
        .update({ status: "complete" })
        .eq("id", generatedFileId)
        .select();
      if (updateFile.error) {
        return {
          error: "Error updating file metadata" + updateFile.error.message,
          status: 500,
        };
      }

      return { data: updateFile.data[0], error: null, status: 201 }; // todo check if the pending thing is corrected or still existing
    } catch (error) {
      return {
        data: null,
        error: "error creating MD file: " + error,
        status: 500,
      };
    }
  },
  async delete(id: string) {
    try {
      const idArray: string[] = [`MD/${id}`];
      const deletedFileStorage = await supabase.storage
        .from("FileStorage")
        .remove(idArray);
      if (deletedFileStorage.error) {
        return {
          data: null,
          error: deletedFileStorage.error.message,
          status: 500,
        };
      }
      const deletedFileDB = await supabase
        .from("md_files")
        .delete()
        .eq("id", id)
        .select();
      if (deletedFileDB.error) {
        return {
          data: null,
          error: "delete error in db: " + deletedFileDB.error,
          status: 500,
        }; //! what if storage delete ok but db db delete nok then there is a ghos data set?
      } else if (!deletedFileDB.data) {
        return { data: null, error: null, status: 200 };
      }
      return { data: deletedFileDB.data, error: null, status: 200 };
    } catch (error) {
      return {
        data: null,
        error: "error deleting MD file: " + error,
        status: 500,
      };
    }
  },
  async rename(id: string, newName: string) {
    try {
      const renamedFile = await supabase
        .from("md_files")
        .update({ name: newName })
        .eq("id", id)
        .select();
      if (renamedFile.error) {
        return {
          data: null,
          error: "rename error in db: " + renamedFile.error,
          status: 500,
        };
      }
      return { data: renamedFile.data, error: null, status: 200 };
    } catch (error) {
      return {
        data: null,
        error: "error renaming MD file: " + error,
        status: 500,
      };
    }
  },
  async getContent(id: string) {
    try {
      const path = `MD/${id}.md`;
      const fileContent = await supabase.storage
        .from("FileStorage")
        .download(path);
      if (fileContent.error) {
        return {
          data: null,
          error:
            "could not get file content from storage: " + fileContent.error,
          status: 500,
        };
      }
      const content = await fileContent.data.text();
      return { data: content, error: null, status: 200 };
    } catch (error) {
      return {
        data: null,
        error: "error getting MD file content: " + error,
        status: 500,
      };
    }
  },
  async saveContent(id: string, newContent: string | null) {
    try {
      //! remove .md because this part of the name
      const newFileContent = await supabase.storage
        .from("FileStorage")
        .update(`MD/${id}.md`, newContent ?? "", {
          contentType: "text/markdown", // set metadata
          upsert: true, // true --> creates file if doesnt exist
        });
      if (newFileContent.error)
        return {
          data: null,
          error: "error saving MD fiel: " + newFileContent.error,
        };
      return { data: "update successfully", error: null, status: 200 };
    } catch (error) {
      return {
        data: null,
        error: "error saving MD file content: " + error,
        status: 500,
      };
    }
  },
  async download(id: string) {
    try {
      const file = await supabase
        .from("md_files")
        .select("name")
        .eq("id", id)
        .single();
      if (file.error || !file) {
        return {
          data: null,
          error:
            "couldnt get info from the downloaded file: " + file.error.message,
          status: 500,
        };
      }
      const folder = "MD";
      const extension = ".md";
      const fullPath = `${folder}/${id}${extension}`;
      //const path = `${folder}/${id}`;
      const nameWithExt = `${file.data.name}.md`;
      const downloadedFile = await supabase.storage
        .from("FileStorage")
        .createSignedUrl(fullPath, 60, {
          //! you have to do full paht because i saved every file with its extension in the name
          download: nameWithExt,
        });
      if (downloadedFile.error || !downloadedFile.data) {
        return {
          data: null,
          error:
            "couldnt get file from bucket: " + downloadedFile.error.message,
          status: 500,
        };
      }
      return { data: downloadedFile.data, error: null, status: 200 };
    } catch (error) {
      return {
        data: null,
        error: "error downloading MD file: " + error,
        status: 500,
      };
    }
  },
  async checkExistence(fileName: string, parentFileId: string | null) {
    try {
      let query = supabase
        .from("md_files")
        .select("*", { count: "exact", head: true })
        .eq("name", fileName);

      // because of uuid could be null
      if (parentFileId === null) {
        query = query.is("parent_folder", null);
      } else {
        query = query.eq("parent_folder", parentFileId);
      }

      const { count, error } = await query;

      // count = 1 combination exists if not then not but if null then db request error

      // is in 2 parts cause i cant do + error.message if count = null
      if (error) {
        return { error: error.message, exists: false, status: 500 };
      } else if (count === null) {
        return { error: "db request error", exists: false, status: 500 };
      }

      if (count > 0) {
        return {
          exists: true,
          status: 409,
          error: null,
        };
      }

      return {
        exists: false,
        status: 200,
        error: null,
      };
    } catch (error) {
      return {
        exists: false,
        error: "Error checking file existence: " + error,
        status: 500,
      };
    }
  },
};
/*
async function checkMDFileExists(
  fileName: string,
  parentFileId: string | null,
) {
  try {
    let query = supabase
      .from("md_files")
      .select("*", { count: "exact", head: true })
      .eq("name", fileName);

    // because of uuid could be null
    if (parentFileId === null) {
      query = query.is("parent_folder", null);
    } else {
      query = query.eq("parent_folder", parentFileId);
    }

    const { count, error } = await query;

    // count = 1 combination exists if not then not but if null then db request error

    // is in 2 parts cause i cant do + error.message if count = null
    if (error) {
      return { error: error.message, exists: false, status: 500 };
    } else if (count === null) {
      return { error: "db request error", exists: false, status: 500 };
    }

    if (count > 0) {
      return {
        exists: true,
        status: 409,
        error: null,
      };
    }

    return {
      exists: false,
      status: 200,
      error: null,
    };
  } catch (error) {
    return {
      exists: false,
      error: "Error checking file existence: " + error,
      status: 500,
    };
  }
}

export async function createFileService(name: string, parentId: string | null) {
  try {
    const fileExists = await checkMDFileExists(name, parentId);
    const generatedFileId = crypto.randomUUID();
    if (fileExists.exists || fileExists.error) {
      return {
        // statement ? true : false
        error: fileExists.exists
          ? "file exist error" + fileExists.error
          : "file error" + fileExists.error,
        status: fileExists.status,
      };
    }
    const newFile = await supabase
      .from("md_files")
      .insert([
        {
          id: generatedFileId,
          name: name,
          parent_folder: parentId,
          status: "pending",
        },
      ]) //idk about date (updated and created) is it default in supabase if not need to look out for so Format is timestampz
      .select();
    if (newFile.error) {
      return {
        error: "couldnt create MD file in db" + newFile.error.message,
        status: 500,
      };
    }

    const storagePath = `MD/${generatedFileId}.md`; //! test with .md if not good remove because i think .md is the name has is not the extension
    const mimeType = "text/markdown";
    const emptyBuffer = Buffer.alloc(0);

    if (!mimeType || !emptyBuffer) {
      return { error: "file mime type or emptybuffer error", status: 500 };
    }
    // upsert (false) gives back error if file already exists
    const fileStorage = await supabase.storage
      .from("FileStorage")
      .upload(storagePath, emptyBuffer, {
        contentType: mimeType,
        upsert: false,
      });
    if (fileStorage.error) {
      // this deletes the data set in db if storage upload is not ok
      try {
        const { error } = await supabase
          .from("file")
          .delete()
          .eq("status", "pending");
        if (error) {
          return {
            error: fileStorage.error + " | " + error.message,
            status: 500,
          };
        }
      } catch (error) {
        return {
          error: "Error cleaning up pending files" + error,
          status: 500,
        };
      }
    }
    // update status to complete
    const updateFile = await supabase
      .from("md_files")
      .update({ status: "complete" })
      .eq("id", generatedFileId)
      .select();
    if (updateFile.error) {
      return {
        error: "Error updating file metadata" + updateFile.error.message,
        status: 500,
      };
    }

    return { data: updateFile.data[0], error: null, status: 201 }; // todo check if the pending thing is corrected or still existing
  } catch (error) {
    return {
      data: null,
      error: "error creating MD file: " + error,
      status: 500,
    };
  }
}

export async function deleteFileService(id: string) {
  try {
    const idArray: string[] = [`MD/${id}`];
    const deletedFileStorage = await supabase.storage
      .from("FileStorage")
      .remove(idArray);
    if (deletedFileStorage.error) {
      return {
        data: null,
        error: deletedFileStorage.error.message,
        status: 500,
      };
    }
    const deletedFileDB = await supabase
      .from("md_files")
      .delete()
      .eq("id", id)
      .select();
    if (deletedFileDB.error) {
      return {
        data: null,
        error: "delete error in db: " + deletedFileDB.error,
        status: 500,
      }; //! what if storage delete ok but db db delete nok then there is a ghos data set?
    } else if (!deletedFileDB.data) {
      return { data: null, error: null, status: 200 };
    }
    return { data: deletedFileDB.data, error: null, status: 200 };
  } catch (error) {
    return {
      data: null,
      error: "error deleting MD file: " + error,
      status: 500,
    };
  }
}

export async function renameFileService(id: string, newName: string) {
  try {
    const renamedFile = await supabase
      .from("md_files")
      .update({ name: newName })
      .eq("id", id)
      .select();
    if (renamedFile.error) {
      return {
        data: null,
        error: "rename error in db: " + renamedFile.error,
        status: 500,
      };
    }
    return { data: renamedFile.data, error: null, status: 200 };
  } catch (error) {
    return {
      data: null,
      error: "error renaming MD file: " + error,
      status: 500,
    };
  }
}

export async function getFileContentService(id: string) {
  try {
    const path = `MD/${id}.md`;
    const fileContent = await supabase.storage
      .from("FileStorage")
      .download(path);
    if (fileContent.error) {
      return {
        data: null,
        error: "could not get file content from storage: " + fileContent.error,
        status: 500,
      };
    }
    const content = await fileContent.data.text();
    return { data: content, error: null, status: 200 };
  } catch (error) {
    return {
      data: null,
      error: "error getting MD file content: " + error,
      status: 500,
    };
  }
}

export async function saveFileContentService(
  id: string,
  newContent: string | null,
) {
  try {
    //! remove .md because this part of the name
    const newFileContent = await supabase.storage
      .from("FileStorage")
      .update(`MD/${id}.md`, newContent ?? "", {
        contentType: "text/markdown", // set metadata
        upsert: true, // true --> creates file if doesnt exist
      });
    if (newFileContent.error)
      return {
        data: null,
        error: "error saving MD fiel: " + newFileContent.error,
      };
    return { data: "update successfully", error: null, status: 200 };
  } catch (error) {
    return {
      data: null,
      error: "error saving MD file content: " + error,
      status: 500,
    };
  }
}

export async function downloadFileService(id: string) {
  try {
    const file = await supabase
      .from("md_files")
      .select("name")
      .eq("id", id)
      .single();
    if (file.error || !file) {
      return {
        data: null,
        error:
          "couldnt get info from the downloaded file: " + file.error.message,
        status: 500,
      };
    }
    const folder = "MD";
    const extension = ".md";
    const fullPath = `${folder}/${id}${extension}`;
    //const path = `${folder}/${id}`;
    const nameWithExt = `${file.data.name}.md`;
    const downloadedFile = await supabase.storage
      .from("FileStorage")
      .createSignedUrl(fullPath, 60, {
        //! you have to do full paht because i saved every file with its extension in the name
        download: nameWithExt,
      });
    if (downloadedFile.error || !downloadedFile.data) {
      return {
        data: null,
        error: "couldnt get file from bucket: " + downloadedFile.error.message,
        status: 500,
      };
    }
    return { data: downloadedFile.data, error: null, status: 200 };
  } catch (error) {
    return {
      data: null,
      error: "error downloading MD file: " + error,
      status: 500,
    };
  }
}
*/
