import { supabase } from "../../index.js";
import { mdFile } from "../../services/md/fileService.js";

export const publicSharedLink = {
  async getContent(token: string) {
    try {
      const sharedLink = await supabase
        .from("shared_links")
        .select("file_id, created_by_username, created_at, expires_at")
        .eq("token", token)
        .single();

      if (!sharedLink.data || sharedLink.error) {
        return {
          data: null,
          error: "error getting link data: " + sharedLink.error,
          status: 500,
        };
      }

      const file = await supabase
        .from("md_files")
        .select("name")
        .eq("id", sharedLink.data.file_id)
        .single();
      if (!file.data || file.error) {
        return {
          data: null,
          error: "error getting file name: " + file.error,
          status: 500,
        };
      }
      const fileContent = await mdFile.getContent(sharedLink.data.file_id);
      if (!fileContent.data || fileContent.error) {
        return {
          data: null,
          error: "error getting file content db: " + fileContent.error,
          status: 500,
        };
      }
      return {
        data: {
          link: {
            created_by_username: sharedLink.data.created_by_username,
            created_at: sharedLink.data.created_at,
            expires_at: sharedLink.data.expires_at,
            file_name: file.data.name,
          },
          content: fileContent.data,
        },
        error: null,
        status: 200,
      };
    } catch (error) {
      return {
        data: null,
        error: "error getting shared link data: " + error,
        status: 500,
      };
    }
  },
};

/*
export async function getSharedLinkContentService(token: string) {
  try {
    const sharedLink = await supabase
      .from("shared_links")
      .select("file_id, created_by_username, created_at, expires_at")
      .eq("token", token)
      .single();

    if (!sharedLink.data || sharedLink.error) {
      return {
        data: null,
        error: "error getting link data: " + sharedLink.error,
        status: 500,
      };
    }

    const file = await supabase
      .from("md_files")
      .select("name")
      .eq("id", sharedLink.data.file_id)
      .single();
    if (!file.data || file.error) {
      return {
        data: null,
        error: "error getting file name: " + file.error,
        status: 500,
      };
    }
    const fileContent = await mdFile.getContent(sharedLink.data.file_id);
    if (!fileContent.data || fileContent.error) {
      return {
        data: null,
        error: "error getting file content db: " + fileContent.error,
        status: 500,
      };
    }
    return {
      data: {
        link: {
          created_by_username: sharedLink.data.created_by_username,
          created_at: sharedLink.data.created_at,
          expires_at: sharedLink.data.expires_at,
          file_name: file.data.name,
        },
        content: fileContent.data,
      },
      error: null,
      status: 200,
    };
  } catch (error) {
    return {
      data: null,
      error: "error getting shared link data: " + error,
      status: 500,
    };
  }
}
*/
