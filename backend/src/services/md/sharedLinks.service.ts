import { supabase } from "../../index.js";
import crypto from "crypto";

export const mdSharedLink = {
  async create(id: string, fileId: string, expiresAt: string | null) {
    try {
      const {
        data: { user },
        error,
      } = await supabase.auth.admin.getUserById(id);
      if (error || !user)
        return { data: null, error: "user not found in db", status: 404 };

      const freshEmail = user.email;
      const freshUsername = user.user_metadata?.username;

      if (!freshEmail || !freshUsername)
        return {
          data: null,
          error: "username or email non-existent",
          status: 400,
        };

      const file = await supabase
        .from("md_files")
        .select("id, name")
        .eq("id", fileId)
        //.eq("owner_id", userId) //! if RLS is on check if the file is owned by the user
        .single();

      if (file.error || !file.data)
        return { data: null, error: "file not found in db", status: 404 };

      const manualId = crypto.randomUUID();
      // 64 characters a-f 0-9
      const token = crypto.randomBytes(32).toString("hex");

      const sharedLink = await supabase
        .from("shared_links")
        .insert([
          {
            id: manualId,
            // name: file.data.name, //! add file name idiot
            file_id: fileId,
            token: token,
            created_by_username: freshUsername,
            created_by_email: freshEmail,
            expires_at: expiresAt,
            created_at: new Date().toISOString(),
          },
        ])
        .select()
        .single();

      if (sharedLink.error || !sharedLink.data) {
        console.log(sharedLink.error);
        return { data: null, error: "error create link", status: 500 };
      }
      return { data: sharedLink.data, error: null, status: sharedLink.status };
    } catch (error) {
      return {
        data: null,
        error: "error deleting MD folder: " + error,
        status: 500,
      };
    }
  },
};

/*
export async function createSharedLinksService(
  id: string,
  fileId: string,
  expiresAt: string | null,
) {
  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.admin.getUserById(id);
    if (error || !user)
      return { data: null, error: "user not found in db", status: 404 };

    const freshEmail = user.email;
    const freshUsername = user.user_metadata?.username;

    if (!freshEmail || !freshUsername)
      return {
        data: null,
        error: "username or email non-existent",
        status: 400,
      };

    const file = await supabase
      .from("md_files")
      .select("id, name")
      .eq("id", fileId)
      //.eq("owner_id", userId) //! if RLS is on check if the file is owned by the user
      .single();

    if (file.error || !file.data)
      return { data: null, error: "file not found in db", status: 404 };

    const manualId = crypto.randomUUID();
    // 64 characters a-f 0-9
    const token = crypto.randomBytes(32).toString("hex");

    const sharedLink = await supabase
      .from("shared_links")
      .insert([
        {
          id: manualId,
          // name: file.data.name, //! add file name idiot
          file_id: fileId,
          token: token,
          created_by_username: freshUsername,
          created_by_email: freshEmail,
          expires_at: expiresAt,
          created_at: new Date().toISOString(),
        },
      ])
      .select()
      .single();

    if (sharedLink.error || !sharedLink.data) {
      console.log(sharedLink.error);
      return { data: null, error: "error create link", status: 500 };
    }
    return { data: sharedLink.data, error: null, status: sharedLink.status };
  } catch (error) {
    return {
      data: null,
      error: "error deleting MD folder: " + error,
      status: 500,
    };
  }
}
*/
